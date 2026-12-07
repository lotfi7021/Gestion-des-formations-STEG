import {
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { Formation } from '../../entities/formation.entity';
import { CandidatesService } from './context/candidates.service';
import type { CandidateSet } from './context/candidates.service';
import {
  countWorkingDays,
  earliestEndDate,
  formatFrDate,
} from './context/candidates.service';
import { HistoryService } from './context/history.service';
import type { HistoryStats } from './context/history.service';
import { FORMATIONS_REPOSITORY } from './context/repositories.tokens';
import { ProposeSessionDto } from './dto/propose-session.dto';
import type { CopilotProposal, CopilotProposeResult } from './planning-copilot.types';
import {
  RagClientService,
  RagRejectedError,
  RagUnavailableError,
  type RagProposal,
  type RagProposeResponse,
} from './rag-client.service';

type FormationRepository = {
  findOne(options: unknown): Promise<Formation | null>;
};

@Injectable()
export class PlanningCopilotService {
  private readonly logger = new Logger(PlanningCopilotService.name);

  constructor(
    @Inject(FORMATIONS_REPOSITORY) private readonly formations: FormationRepository,
    private readonly candidates: CandidatesService,
    private readonly history: HistoryService,
    private readonly rag: RagClientService,
  ) {}

  async propose(dto: ProposeSessionDto): Promise<CopilotProposeResult> {
    const formation = await this.formations.findOne({ where: { id: dto.formationId } });
    if (!formation) {
      throw new NotFoundException('Formation introuvable');
    }

    const debut = new Date(dto.periodeDebut);
    const fin = new Date(dto.periodeFin);

    const candidats = await this.candidates.findCandidates(
      formation,
      debut,
      fin,
      dto.nbJoursSouhaite,
    );

    if (!candidats.formateurs.length) {
      throw new UnprocessableEntityException(
        'Aucun formateur disponible ou compatible avec cette formation sur la période demandée. Vérifiez les spécialités et les disponibilités des formateurs.',
      );
    }
    if (!candidats.creneaux.length) {
      throw new UnprocessableEntityException(
        this.noSlotMessage(debut, fin, dto.nbJoursSouhaite ?? formation.dureeEnJours ?? 1),
      );
    }

    const stats = await this.history.compute(formation);

    let rag: RagProposeResponse;
    try {
      rag = await this.rag.propose(this.toRagPayload(formation, dto, candidats, stats));
    } catch (error) {
      if (error instanceof RagRejectedError) {
        throw new UnprocessableEntityException(error.message);
      }
      if (error instanceof RagUnavailableError) {
        this.logger.error(`Proposition IA indisponible : ${error.message}`);
        throw new ServiceUnavailableException(
          "Le service d'IA de planification est indisponible. Vérifiez que rag-service est démarré puis réessayez.",
        );
      }
      throw error;
    }

    const proposition = this.revalidate(rag.proposition, candidats);

    return {
      proposition,
      stats,
      formateursCandidats: candidats.formateurs,
      creneauxCandidats: candidats.creneaux,
      sources: rag.sources.map((source) => ({
        texte: source.texte,
        note: source.note,
        formationTitre: source.formation_titre,
        sessionId: source.session_id,
      })),
      capaciteMax: candidats.capaciteMax,
    };
  }

  private noSlotMessage(debut: Date, fin: Date, duree: number): string {
    const jours = countWorkingDays(debut, fin);
    if (jours >= duree) {
      return 'Aucun créneau ne peut être réservé sur cette période : les salles sont déjà occupées. Essayez une autre période ou modifiez la durée souhaitée.';
    }
    const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`;
    const finSuggestion = earliestEndDate(debut, duree);
    const suggestion = finSuggestion
      ? ` Élargissez la période jusqu'au ${formatFrDate(finSuggestion)} au moins, ou réduisez la durée souhaitée.`
      : ' Réduisez la durée souhaitée.';
    const besoin = duree > 1 ? `${duree} jours sont nécessaires` : '1 jour est nécessaire';
    return `La période du ${formatFrDate(debut)} au ${formatFrDate(fin)} contient ${pluriel(jours, 'jour')} ouvré${jours > 1 ? 's' : ''} (lundi à vendredi), mais ${besoin}.${suggestion}`;
  }

  private toRagPayload(
    formation: Formation,
    dto: ProposeSessionDto,
    candidats: CandidateSet,
    stats: HistoryStats,
  ): Record<string, unknown> {
    return {
      formation: {
        id: formation.id,
        titre: formation.titre,
        objectifs: formation.objectifs ?? '',
        type: formation.type,
        programme: formation.programme ?? '',
      },
      stats,
      formateurs: candidats.formateurs.map((formateur) => ({
        id: formateur.id,
        nom: formateur.nom,
        specialites: formateur.specialites,
      })),
      creneaux: candidats.creneaux.map((creneau) => ({
        id: creneau.id,
        date_debut: creneau.dateDebut,
        date_fin: creneau.dateFin,
        salle: creneau.salle,
      })),
      capacite_max: candidats.capaciteMax,
      nb_jours_souhaite: dto.nbJoursSouhaite ?? null,
    };
  }

  private revalidate(raw: RagProposal, candidats: CandidateSet): CopilotProposal {
    const formateur = candidats.formateurs.find((f) => f.id === raw.formateur_id);
    if (!formateur) {
      throw new UnprocessableEntityException(
        "La proposition de l'IA utilise un formateur hors de la liste des candidats.",
      );
    }

    const creneau = candidats.creneaux.find((c) => c.id === raw.creneau_id);
    if (!creneau) {
      throw new UnprocessableEntityException(
        "La proposition de l'IA utilise un créneau hors de la liste des candidats.",
      );
    }

    if (
      !Number.isInteger(raw.capacite) ||
      raw.capacite < 1 ||
      raw.capacite > candidats.capaciteMax
    ) {
      throw new UnprocessableEntityException(
        `La capacité proposée par l'IA est invalide (maximum ${candidats.capaciteMax}).`,
      );
    }

    const alternatives = (raw.alternatives ?? []).map((alternative) => {
      const altFormateur = candidats.formateurs.find((f) => f.id === alternative.formateur_id);
      const altCreneau = candidats.creneaux.find((c) => c.id === alternative.creneau_id);
      if (!altFormateur || !altCreneau) {
        throw new UnprocessableEntityException(
          "Une alternative proposée par l'IA est hors de la liste des candidats.",
        );
      }
      return {
        formateurId: altFormateur.id,
        creneauId: altCreneau.id,
        raison: alternative.raison,
      };
    });

    return {
      formateurId: formateur.id,
      formateurNom: formateur.nom,
      creneauId: creneau.id,
      dateDebut: creneau.dateDebut,
      dateFin: creneau.dateFin,
      salle: creneau.salle,
      dureeJours: raw.duree_jours,
      capacite: raw.capacite,
      programmeAdapte: (raw.programme_adapte ?? []).map((day) => ({
        jour: day.jour,
        titre: day.titre,
        contenu: day.contenu,
      })),
      justifications: raw.justifications,
      alternatives,
      risques: raw.risques ?? [],
    };
  }
}

import {
  NotFoundException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { Formation } from '../../../entities/formation.entity';
import { ProposeSessionDto } from './dto/propose-session.dto';
import { PlanningCopilotService } from './planning-copilot.service';
import { RagRejectedError, RagUnavailableError } from './rag-client.service';
import type { RagProposal, RagProposeResponse } from './rag-client.service';
import type { CandidateSet } from './context/candidates.service';
import type { HistoryStats } from './context/history.service';

const formation = {
  id: '11111111-1111-4111-8111-111111111111',
  titre: 'Maintenance électrique',
  objectifs: 'Intervenir en sécurité',
  programme: 'Module 1, Module 2',
  type: 'catalogue',
} as Formation;

const dto: ProposeSessionDto = {
  formationId: formation.id,
  periodeDebut: '2026-12-08',
  periodeFin: '2026-12-10',
  nbJoursSouhaite: 2,
};

const candidats: CandidateSet = {
  formateurs: [{ id: 'fo1', nom: 'Ahmed Ben Ali', specialites: ['Électricité'] }],
  creneaux: [
    { id: '2026-12-08_2026-12-09', dateDebut: '2026-12-08', dateFin: '2026-12-09', salle: 'Salle A' },
  ],
  capaciteMax: 20,
};

const stats: HistoryStats = {
  nbSessions: 6,
  tauxRemplissageMoyen: 78.5,
  noteMoyenne: 4.4,
  nbEvaluations: 12,
  noteParFormateur: [{ formateurId: 'fo1', nom: 'Ahmed Ben Ali', moyenne: 4.7, nbSessions: 3 }],
  dureeMoyenneJours: 2.2,
  capaciteMediane: 20,
  remplissageParMois: [{ mois: '2026-10', tauxMoyen: 80, nbSessions: 2 }],
  tauxAbsenceMoyen: 8.5,
};

function ragResponse(overrides: Partial<RagProposal> = {}): RagProposeResponse {
  return {
    proposition: {
      formateur_id: 'fo1',
      creneau_id: '2026-12-08_2026-12-09',
      duree_jours: 2,
      capacite: 16,
      programme_adapte: [{ jour: 1, titre: 'Mise à niveau', contenu: 'Théorie et exercices' }],
      justifications: {
        formateur: 'Note 4,7/5 sur 3 sessions',
        dates: 'Créneau libre',
        capacite: '16 places sur 20',
        programme: 'Adapté aux retours',
      },
      alternatives: [
        { formateur_id: 'fo1', creneau_id: '2026-12-08_2026-12-09', raison: 'Même profil' },
      ],
      risques: ['Salle à confirmer'],
      ...overrides,
    },
    sources: [
      { texte: 'Trop de théorie', note: 3.5, formation_titre: formation.titre, session_id: 's1' },
    ],
  };
}

function buildService() {
  const formations = { findOne: jest.fn().mockResolvedValue(formation) };
  const candidates = { findCandidates: jest.fn().mockResolvedValue(candidats) };
  const history = { compute: jest.fn().mockResolvedValue(stats) };
  const rag = { propose: jest.fn().mockResolvedValue(ragResponse()) };
  const service = new PlanningCopilotService(
    formations as any,
    candidates as any,
    history as any,
    rag as any,
  );
  return { service, formations, candidates, history, rag };
}

describe('PlanningCopilotService', () => {
  it('renvoie une proposition camelCase et transmet le contrat snake_case au RAG', async () => {
    const { service, rag } = buildService();

    const result = await service.propose(dto);

    expect(result.proposition).toMatchObject({
      formateurId: 'fo1',
      formateurNom: 'Ahmed Ben Ali',
      creneauId: '2026-12-08_2026-12-09',
      dateDebut: '2026-12-08',
      dateFin: '2026-12-09',
      salle: 'Salle A',
      dureeJours: 2,
      capacite: 16,
      risques: ['Salle à confirmer'],
    });
    expect(result.sources[0]).toEqual({
      texte: 'Trop de théorie',
      note: 3.5,
      formationTitre: formation.titre,
      sessionId: 's1',
    });
    expect(result.formateursCandidats).toEqual(candidats.formateurs);
    expect(result.creneauxCandidats).toEqual(candidats.creneaux);

    const payload = rag.propose.mock.calls[0][0];
    expect(payload).toMatchObject({
      formation: { id: formation.id, type: 'catalogue' },
      stats,
      capacite_max: 20,
      nb_jours_souhaite: 2,
      formateurs: [{ id: 'fo1', nom: 'Ahmed Ben Ali', specialites: ['Électricité'] }],
      creneaux: [
        { id: '2026-12-08_2026-12-09', date_debut: '2026-12-08', date_fin: '2026-12-09', salle: 'Salle A' },
      ],
    });
  });

  it('échoue en 422 sans appeler le RAG quand aucun candidat n’existe', async () => {
    const { service, candidates, rag } = buildService();
    candidates.findCandidates.mockResolvedValue({
      formateurs: [],
      creneaux: candidats.creneaux,
      capaciteMax: 20,
    });

    await expect(service.propose(dto)).rejects.toBeInstanceOf(UnprocessableEntityException);
    expect(rag.propose).not.toHaveBeenCalled();
  });

  it('explique le déficit de jours ouvrés quand la période est trop courte', async () => {
    const { service, candidates, rag } = buildService();
    candidates.findCandidates.mockResolvedValue({
      formateurs: candidats.formateurs,
      creneaux: [],
      capaciteMax: 20,
    });

    await expect(service.propose({ ...dto, nbJoursSouhaite: 5 })).rejects.toThrow(
      /du 08\/12\/2026 au 10\/12\/2026 contient 3 jours ouvrés .* mais 5 jours sont nécessaires/,
    );
    expect(rag.propose).not.toHaveBeenCalled();
  });

  it('signale les salles occupées quand la période a assez de jours ouvrés', async () => {
    const { service, candidates } = buildService();
    candidates.findCandidates.mockResolvedValue({
      formateurs: candidats.formateurs,
      creneaux: [],
      capaciteMax: 20,
    });

    await expect(service.propose(dto)).rejects.toThrow(/salles sont déjà occupées/);
  });

  it('renvoie 404 quand la formation n’existe pas', async () => {
    const { service, formations } = buildService();
    formations.findOne.mockResolvedValue(null);

    await expect(service.propose(dto)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('renvoie 422 quand le RAG choisit un formateur hors liste', async () => {
    const { service, rag } = buildService();
    rag.propose.mockResolvedValue(ragResponse({ formateur_id: 'inconnu' }));

    await expect(service.propose(dto)).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it('renvoie 422 quand le RAG choisit un créneau hors liste', async () => {
    const { service, rag } = buildService();
    rag.propose.mockResolvedValue(ragResponse({ creneau_id: '2026-12-30_2026-12-31' }));

    await expect(service.propose(dto)).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it('renvoie 422 quand la capacité dépasse la salle', async () => {
    const { service, rag } = buildService();
    rag.propose.mockResolvedValue(ragResponse({ capacite: 50 }));

    await expect(service.propose(dto)).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it('renvoie 422 quand une alternative sort de la liste des candidats', async () => {
    const { service, rag } = buildService();
    rag.propose.mockResolvedValue(
      ragResponse({
        alternatives: [{ formateur_id: 'inconnu', creneau_id: '2026-12-08_2026-12-09', raison: 'x' }],
      }),
    );

    await expect(service.propose(dto)).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it('renvoie 422 quand le RAG rejette la proposition après sa nouvelle tentative', async () => {
    const { service, rag } = buildService();
    rag.propose.mockRejectedValue(new RagRejectedError('Proposition invalide : JSON incomplet'));

    await expect(service.propose(dto)).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it('renvoie 503 quand le microservice est injoignable', async () => {
    const { service, rag } = buildService();
    rag.propose.mockRejectedValue(new RagUnavailableError('rag-service injoignable'));

    await expect(service.propose(dto)).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});

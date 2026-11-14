import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from '../entities/user.entity';
import { Entreprise } from '../entities/entreprise.entity';
import { Formation } from '../entities/formation.entity';
import { Session } from '../entities/session.entity';
import { Inscription } from '../entities/inscription.entity';
import { Presence } from '../entities/presence.entity';
import { Evaluation } from '../entities/evaluation.entity';
import { UserRole, FormationType, PresenceStatus, StatutPaiement } from '../common/enums';

const DEMO_MARKER = 'Session de démonstration';
const DEMO_PARTICIPANT_EMAILS = [
  'lotfimaklouf6000@gmail.com',
  'demo.p1@steg.tn',
  'demo.p2@steg.tn',
  'demo.p3@steg.tn',
  'demo.p4@steg.tn',
  'demo.p5@steg.tn',
  'demo.p6@steg.tn',
  'demo.p7@steg.tn',
];

function requireSeedPassword(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} doit être défini pour exécuter le seed de démonstration.`);
  }
  return value;
}

@Injectable()
export class SeedService implements OnApplicationBootstrap {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Entreprise)
    private readonly entrepriseRepository: Repository<Entreprise>,
    @InjectRepository(Formation)
    private readonly formationRepository: Repository<Formation>,
    @InjectRepository(Session)
    private readonly sessionRepository: Repository<Session>,
    @InjectRepository(Inscription)
    private readonly inscriptionRepository: Repository<Inscription>,
    @InjectRepository(Presence)
    private readonly presenceRepository: Repository<Presence>,
    @InjectRepository(Evaluation)
    private readonly evaluationRepository: Repository<Evaluation>,
  ) {}

  async onApplicationBootstrap() {
    if (process.env.NODE_ENV === 'production') {
      return;
    }
    await this.seedEntreprises();
    await this.seedUsers();
    await this.seedFormations();
    await this.seedDemoHistory();
  }

  private async seedEntreprises() {
    const directions = [
      {
        nom: 'STEG - District de Tunis',
        email: 'district.tunis@steg.tn',
        codeDirection: 'D-TUN',
        typeDirection: 'District',
        localisation: 'Tunis',
      },
    ];
//hjjhjy
    for (const d of directions) {
      const dir = await this.entrepriseRepository.findOneBy({ email: d.email });
      if (!dir) {
        await this.entrepriseRepository.save(this.entrepriseRepository.create(d));
        console.log(`✓ Direction seedée : ${d.nom}`);
      }
    }
  }

  private async seedUsers() {
    const adminPassword = requireSeedPassword('SEED_ADMIN_PASSWORD');
    const formateurPassword = requireSeedPassword('SEED_FORMATEUR_PASSWORD');
    const participantPassword = requireSeedPassword('SEED_PARTICIPANT_PASSWORD');
    const users = [
      {
        username: 'admin',
        email: 'lotfi.makhlouf@sesame.com.tn',
        password: adminPassword,
        role: UserRole.ADMIN,
        nom: 'Admin',
        prenom: 'Super',
        directionText: 'Direction de la Formation',
      },
      {
        username: 'formateur',
        email: 'lotfimakhlouf2000@gmail.com',
        password: formateurPassword,
        role: UserRole.FORMATEUR,
        nom: 'Ben Salah',
        prenom: 'Ahmed',
        qualifications: 'Formateur certifié habilitations électriques',
        specialites: 'Électricité industrielle, Sécurité HTA',
        noteGlobale: 4.7,
      },
      {
        username: 'leila.chaabane',
        email: 'leila.chaabane@steg.tn',
        password: formateurPassword,
        role: UserRole.FORMATEUR,
        nom: 'Chaabane',
        prenom: 'Leïla',
        qualifications: 'Préventeur HSE certifié',
        specialites: 'QHSE, Hygiène et sécurité, Environnement',
        noteGlobale: 4.6,
      },
      {
        username: 'karim.jlassi',
        email: 'karim.jlassi@steg.tn',
        password: formateurPassword,
        role: UserRole.FORMATEUR,
        nom: 'Jlassi',
        prenom: 'Karim',
        qualifications: 'Chef de projet PMP',
        specialites: 'Gestion de projet, Planification, Management',
        noteGlobale: 3.9,
      },
      {
        username: 'sami.trabelsi',
        email: 'sami.trabelsi@steg.tn',
        password: formateurPassword,
        role: UserRole.FORMATEUR,
        nom: 'Trabelsi',
        prenom: 'Sami',
        qualifications: 'Formateur habilitations électriques et consignation',
        specialites:
          'Habilitations électriques, Consignation, Sécurité HTA, Électricité industrielle',
        noteGlobale: 4.5,
      },
      {
        username: 'nadia.bouazizi',
        email: 'nadia.bouazizi@steg.tn',
        password: formateurPassword,
        role: UserRole.FORMATEUR,
        nom: 'Bouazizi',
        prenom: 'Nadia',
        qualifications: 'Formatrice QHSE et management',
        specialites: 'QHSE, Normes ISO, Management, Gestion de projet, Hygiène et sécurité',
        noteGlobale: 4.3,
      },
      {
        username: 'participant',
        email: 'lotfimaklouf6000@gmail.com',
        password: participantPassword,
        role: UserRole.PARTICIPANT,
        nom: 'Trabelsi',
        prenom: 'Mohamed',
        poste: 'Technicien de maintenance',
        departement: 'District de Bizerte',
        directionText: 'District de Bizerte',
      },
      ...this.demoParticipants(participantPassword),
    ];

    for (const userData of users) {
      let user = await this.userRepository.findOneBy({ email: userData.email });
      if (!user) {
        user = await this.userRepository.findOneBy({ username: userData.username });
      }
      if (!user) {
        const hashedPassword = await bcrypt.hash(userData.password, 10);
        try {
          user = await this.userRepository.save(
            this.userRepository.create({ ...userData, password: hashedPassword }),
          );
          console.log(`✓ ${userData.role} seedé : ${userData.email}`);
        } catch (err: any) {
          if (err.code === 'ER_DUP_ENTRY') {
            console.log(`✓ ${userData.role} déjà existant : ${userData.email}`);
          } else {
            throw err;
          }
        }
      } else if (!user.isActive) {
        await this.userRepository.update(user.id, { isActive: true });
        console.log(`✓ ${userData.role} activé : ${userData.email}`);
      }
    }

    const formateurNotes: Record<string, number> = {
      'lotfimakhlouf2000@gmail.com': 4.7,
      'leila.chaabane@steg.tn': 4.6,
      'karim.jlassi@steg.tn': 3.9,
      'sami.trabelsi@steg.tn': 4.5,
      'nadia.bouazizi@steg.tn': 4.3,
    };

    for (const [email, note] of Object.entries(formateurNotes)) {
      const formateur = await this.userRepository.findOneBy({ email });
      if (formateur && !Number(formateur.noteGlobale)) {
        await this.userRepository.update(formateur.id, { noteGlobale: note });
      }
    }
  }

  private demoParticipants(password: string) {
    const profils = [
      { nom: 'Khelifi', prenom: 'Sana', poste: 'Chargée de formation' },
      { nom: 'Bouazizi', prenom: 'Walid', poste: 'Technicien HTA' },
      { nom: 'Mansouri', prenom: 'Ines', poste: 'Ingénieure QHSE' },
      { nom: 'Ferchichi', prenom: 'Yassine', poste: 'Planificateur' },
      { nom: 'Ghanmi', prenom: 'Rim', poste: 'Assistante projet' },
      { nom: 'Hamdi', prenom: 'Nizar', poste: 'Agent d’exploitation' },
      { nom: 'Sassi', prenom: 'Amira', poste: 'Responsable maintenance' },
    ];

    return profils.map((profil, index) => ({
      username: `demo.p${index + 1}`,
      email: `demo.p${index + 1}@steg.tn`,
      password,
      role: UserRole.PARTICIPANT,
      nom: profil.nom,
      prenom: profil.prenom,
      poste: profil.poste,
      departement: index % 2 === 0 ? 'District de Tunis' : 'District de Bizerte',
      directionText: index % 2 === 0 ? 'District de Tunis' : 'District de Bizerte',
    }));
  }

  private async seedFormations() {
    const formations = [
      {
        titre: 'BC/CBR - Consignation et Rétablissement',
        description: 'Formation combinée consignation et rétablissement pour techniciens polyvalents.',
        objectifs: 'Maîtriser les procédures de consignation et de rétablissement, assurer la sécurité des interventions.',
        prerequis: 'Habilitation B0/H0V',
        categorie: 'Habilitations Électriques',
        tarif: 2800,
        type: FormationType.CATALOGUE,
        programme:
          'Jour 1 : cadre réglementaire et risques électriques\nJour 2 : préparation et pose des consignations\nJour 3 : vérifications et essais\nJour 4 : rétablissement et remise en service\nJour 5 : mises en situation et évaluation',
        dureeEnHeures: 35,
        dureeEnJours: 5,
        capaciteMax: 8,
      },
      {
        titre: 'Hygiène et Sécurité au Travail (HSE)',
        description: "Formation globale aux principes d'hygiène, sécurité et environnement en milieu industriel.",
        objectifs: 'Identifier les risques professionnels, appliquer les règles HSE, utiliser les EPI.',
        prerequis: 'Aucun',
        categorie: 'QHSE / Normes',
        tarif: 900,
        type: FormationType.CATALOGUE,
        programme:
          'Matin : analyse des risques et cadre réglementaire\nAprès-midi : EPI, prévention incendie et études de cas terrain',
        dureeEnHeures: 7,
        dureeEnJours: 1,
        capaciteMax: 20,
      },
      {
        titre: 'Gestion de projet et planification',
        description: 'Méthodes et outils pour planifier, suivre et piloter les projets de la STEG.',
        objectifs: 'Construire un planning réaliste, gérer les ressources et anticiper les risques projet.',
        prerequis: 'Aucun',
        categorie: 'Management / Projet',
        tarif: 1500,
        type: FormationType.CATALOGUE,
        programme:
          'Jour 1 : cadrage et découpage du projet\nJour 2 : planning, charges et chemin critique\nJour 3 : suivi, indicateurs et gestion des risques',
        dureeEnHeures: 21,
        dureeEnJours: 3,
        capaciteMax: 15,
      },
    ];

    for (const f of formations) {
      const existing = await this.formationRepository.findOneBy({ titre: f.titre });
      if (!existing) {
        await this.formationRepository.save(this.formationRepository.create(f));
        console.log(`✓ Formation seedée : ${f.titre}`);
      } else if (!existing.programme) {
        await this.formationRepository.update(existing.id, { programme: f.programme });
        console.log(`✓ Programme complété : ${f.titre}`);
      }
    }
  }

  /**
   * Historique de démonstration : sessions passées, inscriptions, présences
   * et évaluations commentées pour alimenter le copilote de planification.
   * Le seed n'appelle jamais rag-service : le backfill s'en charge.
   */
  private async seedDemoHistory() {
    const existing = await this.sessionRepository.count({ where: { notes: DEMO_MARKER } });
    if (existing > 0) {
      console.log('✓ Historique de démonstration déjà présent');
      return;
    }

    const [formations, formateurs, participants] = await Promise.all([
      this.formationRepository.find({
        where: {
          titre: In([
            'BC/CBR - Consignation et Rétablissement',
            'Hygiène et Sécurité au Travail (HSE)',
            'Gestion de projet et planification',
          ]),
        },
      }),
      this.userRepository.find({
        where: {
          email: In([
            'lotfimakhlouf2000@gmail.com',
            'leila.chaabane@steg.tn',
            'karim.jlassi@steg.tn',
          ]),
        },
      }),
      this.userRepository.find({
        where: { email: In(DEMO_PARTICIPANT_EMAILS) },
        order: { email: 'ASC' },
      }),
    ]);

    if (formations.length < 3 || formateurs.length < 3 || participants.length < 4) {
      console.log("✓ Historique de démonstration ignoré (données de base incomplètes)");
      return;
    }

    const byTitle = new Map(formations.map((f) => [f.titre, f]));
    const byEmail = new Map(formateurs.map((f) => [f.email, f]));

    const plans = [
      {
        titre: 'BC/CBR - Consignation et Rétablissement',
        formateurEmail: 'lotfimakhlouf2000@gmail.com',
        capacites: [8, 6, 10, 8, 12, 10],
        remplissages: [8, 5, 8, 4, 8, 5],
        commentaires: [
          'Trop de théorie, pas assez d’exercices pratiques.',
          'Excellent formateur, supports clairs et mises en situation réalistes.',
          'Les procédures de consignation sont maintenant limpides, merci.',
          'Rythme un peu rapide sur le rétablissement, prévoir plus de temps.',
        ],
      },
      {
        titre: 'Hygiène et Sécurité au Travail (HSE)',
        formateurEmail: 'leila.chaabane@steg.tn',
        capacites: [10, 8, 12, 10, 14, 10],
        remplissages: [8, 5, 8, 6, 8, 4],
        commentaires: [
          'Bonne pédagogie, beaucoup d’exemples concrets du terrain.',
          'Manque de temps pour les études de cas, mais contenu solide.',
          'Formatrice à l’écoute, réponses précises aux questions.',
          'Les supports mériteraient d’être actualisés avec les dernières consignes.',
        ],
      },
      {
        titre: 'Gestion de projet et planification',
        formateurEmail: 'karim.jlassi@steg.tn',
        capacites: [8, 8, 10, 8, 10, 8],
        remplissages: [6, 5, 7, 4, 8, 5],
        commentaires: [
          'Outils de planification très pertinents et directement applicables.',
          'Le support est dense : prévoir une version allégée pour les débutants.',
          'Animation dynamique, bonne gestion des exercices en groupe.',
          'Le formateur répond précisément aux questions, mais manque d’exemples STEG.',
        ],
      },
    ];

    const notesPool = [4.8, 4.4, 3.2, 4.9, 3.8, 4.1];
    const now = new Date();
    let createdSessions = 0;

    for (const plan of plans) {
      const formation = byTitle.get(plan.titre);
      const formateur = byEmail.get(plan.formateurEmail);
      if (!formation || !formateur) continue;

      for (let index = 0; index < 6; index += 1) {
        const monthsAgo = 8 - index;
        const debut = new Date(
          Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthsAgo, 8, 8, 0, 0),
        );
        const fin = new Date(debut);
        fin.setUTCDate(fin.getUTCDate() + Math.max(0, (formation.dureeEnJours ?? 1) - 1));

        const capacite = plan.capacites[index];
        const enrollment = participants.slice(0, Math.min(plan.remplissages[index], participants.length));

        const session = await this.sessionRepository.save(
          this.sessionRepository.create({
            formation,
            formateurs: [formateur],
            participants: enrollment,
            dateDebut: debut,
            dateFin: fin,
            heureDebut: '08:30:00',
            heureFin: '16:30:00',
            lieu: 'Centre de formation STEG - Tunis',
            salle: index % 2 === 0 ? 'Salle A' : 'Salle B',
            capaciteMax: capacite,
            nombreParticipants: enrollment.length,
            isCompleted: true,
            notes: DEMO_MARKER,
          }),
        );
        createdSessions += 1;

        await this.inscriptionRepository.save(
          enrollment.map((participant) =>
            this.inscriptionRepository.create({
              userId: participant.id,
              sessionId: session.id,
              montant: formation.tarif ?? 0,
              statutPaiement: StatutPaiement.PAYE,
              methodePaiement: 'virement',
              datePaiement: debut,
            }),
          ),
        );

        await this.presenceRepository.save(
          enrollment.map((participant, position) =>
            this.presenceRepository.create({
              user: participant,
              session,
              datePresence: debut,
              statutFormation:
                (index + position) % 7 === 0 ? PresenceStatus.ABSENT : PresenceStatus.PRESENT,
              statutCantine: PresenceStatus.PRESENT,
            }),
          ),
        );

        const evaluateurs = enrollment.slice(0, Math.min(3, enrollment.length));
        await this.evaluationRepository.save(
          evaluateurs.map((participant, position) => {
            const note = notesPool[(index + position) % notesPool.length];
            return this.evaluationRepository.create({
              note,
              commentaire: plan.commentaires[(index * 2 + position) % plan.commentaires.length],
              dateEvaluation: fin,
              formateur,
              session,
              participant,
              isValidated: true,
              recommande: note >= 4,
            });
          }),
        );
      }
    }

    console.log(`✓ Historique de démonstration seedé : ${createdSessions} sessions passées`);
  }
}

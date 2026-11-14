import { CandidatesService } from './candidates.service';
import { UserRole } from '../../../common/enums';
import type { Formation } from '../../../entities/formation.entity';
import type { Session } from '../../../entities/session.entity';
import type { User } from '../../../entities/user.entity';

const formation = {
  id: 'formation-1',
  titre: 'Maintenance électrique industrielle',
  categorie: 'Technique',
  objectifs: 'Diagnostiquer et réparer les installations électriques',
  programme: 'Habilitation, mesures, sécurité',
  type: 'catalogue',
  dureeEnJours: 2,
  capaciteMax: 20,
} as Formation;

function buildUser(overrides: Partial<User>): User {
  return {
    id: 'user-1',
    prenom: 'Ahmed',
    nom: 'Ben Ali',
    role: UserRole.FORMATEUR,
    isActive: true,
    noteGlobale: 4,
    specialites: null,
    disponibilites: null,
    ...overrides,
  } as User;
}

function buildService(users: User[], sessions: Partial<Session>[] = []) {
  const usersRepo = { find: jest.fn().mockResolvedValue(users) };
  const sessionsRepo = { find: jest.fn().mockResolvedValue(sessions) };
  const service = new CandidatesService(usersRepo as any, sessionsRepo as any);
  return { service, usersRepo, sessionsRepo };
}

describe('CandidatesService', () => {
  const debut = new Date('2026-12-08T00:00:00.000Z');
  const fin = new Date('2026-12-10T00:00:00.000Z');

  it('ne retient que les formateurs compatibles, disponibles et libres', async () => {
    const { service } = buildService([
      buildUser({ id: 'f1', nom: 'Ben Ali', prenom: 'Ahmed', noteGlobale: 4.7 }),
      buildUser({
        id: 'f2',
        nom: 'Trabelsi',
        prenom: 'Sami',
        noteGlobale: 5,
        specialites: 'Comptabilité, Finance',
      }),
      buildUser({
        id: 'f3',
        nom: 'Gharbi',
        prenom: 'Nadia',
        noteGlobale: 4.9,
        specialites: 'Maintenance électrique',
        disponibilites: [{ jour: 'lundi', heureDebut: '08:00', heureFin: '17:00' }],
      }),
    ]);

    const result = await service.findCandidates(formation, debut, fin);

    expect(result.formateurs).toEqual([
      { id: 'f1', nom: 'Ahmed Ben Ali', specialites: [] },
    ]);
  });

  it('classe les formateurs par note décroissante', async () => {
    const { service } = buildService([
      buildUser({ id: 'f1', nom: 'Bas', prenom: 'Note', noteGlobale: 3.2 }),
      buildUser({ id: 'f2', nom: 'Haut', prenom: 'Note', noteGlobale: 4.8 }),
    ]);

    const result = await service.findCandidates(formation, debut, fin);

    expect(result.formateurs.map((f) => f.id)).toEqual(['f2', 'f1']);
  });

  it('exclut un formateur déjà mobilisé sur une session chevauchante', async () => {
    const { service } = buildService([buildUser({ id: 'f1' })], [
      {
        dateDebut: new Date('2026-12-09T00:00:00.000Z'),
        dateFin: new Date('2026-12-09T00:00:00.000Z'),
        salle: 'Salle A',
        capaciteMax: 15,
        formateurs: [{ id: 'f1' } as User],
      },
    ]);

    const result = await service.findCandidates(formation, debut, fin);

    expect(result.formateurs).toEqual([]);
  });

  it('exclut un formateur dont les disponibilités ne couvrent pas la période', async () => {
    const { service } = buildService([
      buildUser({
        id: 'f1',
        disponibilites: [{ jour: 'samedi', heureDebut: '08:00', heureFin: '12:00' }],
      }),
    ]);

    const result = await service.findCandidates(formation, debut, fin);

    expect(result.formateurs).toEqual([]);
  });

  it('génère des créneaux à identifiants stables en évitant les salles occupées', async () => {
    const { service } = buildService([], [
      {
        dateDebut: new Date('2026-12-08T00:00:00.000Z'),
        dateFin: new Date('2026-12-09T00:00:00.000Z'),
        salle: 'Salle A',
        capaciteMax: 30,
        formateurs: [],
      },
    ]);

    const periodDebut = new Date('2026-12-07T00:00:00.000Z');
    const periodFin = new Date('2026-12-11T00:00:00.000Z');

    const result = await service.findCandidates(formation, periodDebut, periodFin);

    expect(result.creneaux).toEqual([
      { id: '2026-12-07_2026-12-08', dateDebut: '2026-12-07', dateFin: '2026-12-08', salle: 'Salle B' },
      { id: '2026-12-09_2026-12-10', dateDebut: '2026-12-09', dateFin: '2026-12-10', salle: 'Salle B' },
    ]);
  });

  it('ne propose aucun créneau sur un week-end', async () => {
    const { service } = buildService([]);

    const result = await service.findCandidates(
      formation,
      new Date('2026-12-12T00:00:00.000Z'),
      new Date('2026-12-13T00:00:00.000Z'),
    );

    expect(result.creneaux).toEqual([]);
    expect(result.capaciteMax).toBe(20);
  });

  it('plafonne la capacité à celle de la formation', async () => {
    const { service } = buildService([], [
      {
        dateDebut: new Date('2026-11-02T00:00:00.000Z'),
        dateFin: new Date('2026-11-02T00:00:00.000Z'),
        salle: 'Salle A',
        capaciteMax: 40,
        formateurs: [],
      },
    ]);

    const result = await service.findCandidates(formation, debut, fin);

    expect(result.capaciteMax).toBe(20);
  });

  it('utilise la durée souhaitée quand elle est fournie', async () => {
    const { service } = buildService([]);

    const result = await service.findCandidates(formation, debut, fin, 1);

    expect(result.creneaux).toEqual([
      { id: '2026-12-08_2026-12-08', dateDebut: '2026-12-08', dateFin: '2026-12-08', salle: 'Salle A' },
      { id: '2026-12-09_2026-12-09', dateDebut: '2026-12-09', dateFin: '2026-12-09', salle: 'Salle A' },
      { id: '2026-12-10_2026-12-10', dateDebut: '2026-12-10', dateFin: '2026-12-10', salle: 'Salle A' },
    ]);
  });

  it('ignore les accents lors de la comparaison des spécialités', async () => {
    const { service } = buildService([
      buildUser({ id: 'f1', specialites: 'Électricité' }),
    ]);

    const result = await service.findCandidates(formation, debut, fin);

    expect(result.formateurs).toHaveLength(1);
  });
});

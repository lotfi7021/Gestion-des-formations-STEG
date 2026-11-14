import { DataSource } from 'typeorm';
import { HistoryService } from './history.service';
import type { Formation } from '../../../entities/formation.entity';

const formation = {
  id: 'formation-1',
  type: 'catalogue',
} as Formation;

function buildService() {
  const query = jest.fn();
  const service = new HistoryService({ query } as unknown as DataSource);
  return { service, query };
}

describe('HistoryService', () => {
  it('calcule les statistiques à partir des sessions, notes et présences', async () => {
    const { service, query } = buildService();

    query
      .mockResolvedValueOnce([
        {
          id: 's1',
          dateDebut: '2026-01-05T00:00:00.000Z',
          dateFin: '2026-01-06T00:00:00.000Z',
          capaciteMax: 20,
          inscrits: 10,
        },
        {
          id: 's2',
          dateDebut: '2026-02-10T00:00:00.000Z',
          dateFin: '2026-02-12T00:00:00.000Z',
          capaciteMax: '10',
          inscrits: '10',
        },
      ])
      .mockResolvedValueOnce([
        { formateurId: 'fo1', prenom: 'Ahmed', nom: 'Ben Ali', moyenne: '4.7', nbSessions: '3' },
        { formateurId: 'fo2', prenom: 'Sami', nom: 'Trabelsi', moyenne: '3.5', nbSessions: 1 },
      ])
      .mockResolvedValueOnce([{ noteMoyenne: '4.25', nbEvaluations: '4' }])
      .mockResolvedValueOnce([{ total: '40', absents: '4' }]);

    const stats = await service.compute(formation);

    expect(stats.nbSessions).toBe(2);
    expect(stats.tauxRemplissageMoyen).toBe(75);
    expect(stats.noteMoyenne).toBe(4.25);
    expect(stats.nbEvaluations).toBe(4);
    expect(stats.noteParFormateur).toEqual([
      { formateurId: 'fo1', nom: 'Ahmed Ben Ali', moyenne: 4.7, nbSessions: 3 },
      { formateurId: 'fo2', nom: 'Sami Trabelsi', moyenne: 3.5, nbSessions: 1 },
    ]);
    expect(stats.dureeMoyenneJours).toBe(2.5);
    expect(stats.capaciteMediane).toBe(15);
    expect(stats.remplissageParMois).toEqual([
      { mois: '2026-01', tauxMoyen: 50, nbSessions: 1 },
      { mois: '2026-02', tauxMoyen: 100, nbSessions: 1 },
    ]);
    expect(stats.tauxAbsenceMoyen).toBe(10);
  });

  it('renvoie des statistiques neutres sans historique', async () => {
    const { service, query } = buildService();

    query
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ noteMoyenne: null, nbEvaluations: 0 }])
      .mockResolvedValueOnce([{ total: 0, absents: null }]);

    const stats = await service.compute(formation);

    expect(stats).toMatchObject({
      nbSessions: 0,
      tauxRemplissageMoyen: 0,
      noteMoyenne: 0,
      nbEvaluations: 0,
      noteParFormateur: [],
      dureeMoyenneJours: 0,
      capaciteMediane: 0,
      remplissageParMois: [],
      tauxAbsenceMoyen: 0,
    });
  });

  it('ignore les sessions sans capacité dans le taux de remplissage', async () => {
    const { service, query } = buildService();

    query
      .mockResolvedValueOnce([
        {
          id: 's1',
          dateDebut: '2026-03-02T00:00:00.000Z',
          dateFin: '2026-03-02T00:00:00.000Z',
          capaciteMax: null,
          inscrits: 5,
        },
      ])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ noteMoyenne: null, nbEvaluations: 0 }])
      .mockResolvedValueOnce([{ total: 0, absents: 0 }]);

    const stats = await service.compute(formation);

    expect(stats.tauxRemplissageMoyen).toBe(0);
    expect(stats.remplissageParMois).toEqual([]);
    expect(stats.dureeMoyenneJours).toBe(1);
  });

  it('interroge la base avec la formation et son type', async () => {
    const { service, query } = buildService();

    query
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ noteMoyenne: null, nbEvaluations: 0 }])
      .mockResolvedValueOnce([{ total: 0, absents: 0 }]);

    await service.compute(formation);

    expect(query).toHaveBeenCalledTimes(4);
    for (const call of query.mock.calls) {
      expect(call[1]).toEqual(['formation-1', 'catalogue']);
    }
  });
});

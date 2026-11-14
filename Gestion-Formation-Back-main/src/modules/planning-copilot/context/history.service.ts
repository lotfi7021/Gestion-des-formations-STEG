import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { Formation } from '../../../entities/formation.entity';

export type FormateurStat = {
  formateurId: string;
  nom: string;
  moyenne: number;
  nbSessions: number;
};

export type FillByMonth = {
  mois: string;
  tauxMoyen: number;
  nbSessions: number;
};

export type HistoryStats = {
  nbSessions: number;
  tauxRemplissageMoyen: number;
  noteMoyenne: number;
  nbEvaluations: number;
  noteParFormateur: FormateurStat[];
  dureeMoyenneJours: number;
  capaciteMediane: number;
  remplissageParMois: FillByMonth[];
  tauxAbsenceMoyen: number;
};

type SessionRow = {
  id: string;
  dateDebut: Date | string;
  dateFin: Date | string;
  capaciteMax: number | string | null;
  inscrits: number | string;
};

type NoteRow = {
  formateurId: string;
  prenom: string | null;
  nom: string | null;
  moyenne: number | string | null;
  nbSessions: number | string;
};

type GlobalNoteRow = {
  noteMoyenne: number | string | null;
  nbEvaluations: number | string;
};

type PresenceRow = {
  total: number | string | null;
  absents: number | string | null;
};

/**
 * Statistiques historiques calculées en SQL pour la formation demandée
 * (et les sessions du même type de formation). Elles alimentent le prompt
 * du LLM et servent de chiffres dans les justifications.
 */
@Injectable()
export class HistoryService {
  constructor(private readonly dataSource: DataSource) {}

  async compute(formation: Formation): Promise<HistoryStats> {
    const scope = [formation.id, formation.type];

    const [sessionRows, noteRows, globalRows, presenceRows] = await Promise.all([
      this.dataSource.query(
        `SELECT s.id AS id,
                s.dateDebut AS dateDebut,
                s.dateFin AS dateFin,
                s.capaciteMax AS capaciteMax,
                (SELECT COUNT(*) FROM session_participants sp WHERE sp.session_id = s.id) AS inscrits
         FROM sessions s
         INNER JOIN formations f ON f.id = s.formationId
         WHERE s.isCancelled = 0
           AND (s.formationId = ? OR f.type = ?)`,
        scope,
      ) as Promise<SessionRow[]>,
      this.dataSource.query(
        `SELECT e.formateurId AS formateurId,
                MAX(u.prenom) AS prenom,
                MAX(u.nom) AS nom,
                AVG(e.note) AS moyenne,
                COUNT(DISTINCT e.sessionId) AS nbSessions
         FROM evaluations e
         INNER JOIN sessions s ON s.id = e.sessionId
         INNER JOIN formations f ON f.id = s.formationId
         LEFT JOIN users u ON u.id = e.formateurId
         WHERE s.isCancelled = 0
           AND (s.formationId = ? OR f.type = ?)
         GROUP BY e.formateurId`,
        scope,
      ) as Promise<NoteRow[]>,
      this.dataSource.query(
        `SELECT AVG(e.note) AS noteMoyenne, COUNT(*) AS nbEvaluations
         FROM evaluations e
         INNER JOIN sessions s ON s.id = e.sessionId
         INNER JOIN formations f ON f.id = s.formationId
         WHERE s.isCancelled = 0
           AND (s.formationId = ? OR f.type = ?)`,
        scope,
      ) as Promise<GlobalNoteRow[]>,
      this.dataSource.query(
        `SELECT COUNT(*) AS total,
                SUM(CASE WHEN p.statutFormation = 'absent' THEN 1 ELSE 0 END) AS absents
         FROM presences p
         INNER JOIN sessions s ON s.id = p.sessionId
         INNER JOIN formations f ON f.id = s.formationId
         WHERE s.isCancelled = 0
           AND (s.formationId = ? OR f.type = ?)`,
        scope,
      ) as Promise<PresenceRow[]>,
    ]);

    const nbSessions = sessionRows.length;

    const fills = sessionRows
      .filter((row) => Number(row.capaciteMax) > 0)
      .map((row) =>
        Math.min(100, (Number(row.inscrits) / Number(row.capaciteMax)) * 100),
      );

    const durations = sessionRows.map((row) => {
      const start = new Date(row.dateDebut).getTime();
      const end = new Date(row.dateFin).getTime();
      return Math.max(1, Math.round((end - start) / 86_400_000) + 1);
    });

    const capacities = sessionRows
      .map((row) => Number(row.capaciteMax))
      .filter((capacity) => capacity > 0);

    const global = globalRows[0];
    const presence = presenceRows[0];
    const totalPresences = Number(presence?.total ?? 0);
    const absents = Number(presence?.absents ?? 0);

    return {
      nbSessions,
      tauxRemplissageMoyen: round(fills.length ? average(fills) : 0, 1),
      noteMoyenne: global?.noteMoyenne != null ? round(Number(global.noteMoyenne), 2) : 0,
      nbEvaluations: Number(global?.nbEvaluations ?? 0),
      noteParFormateur: noteRows.map((row) => ({
        formateurId: row.formateurId,
        nom: `${row.prenom ?? ''} ${row.nom ?? ''}`.trim() || 'Formateur inconnu',
        moyenne: round(Number(row.moyenne ?? 0), 2),
        nbSessions: Number(row.nbSessions ?? 0),
      })),
      dureeMoyenneJours: round(durations.length ? average(durations) : 0, 1),
      capaciteMediane: Math.round(median(capacities)),
      remplissageParMois: this.fillByMonth(sessionRows),
      tauxAbsenceMoyen: totalPresences
        ? round((absents / totalPresences) * 100, 1)
        : 0,
    };
  }

  private fillByMonth(sessionRows: SessionRow[]): FillByMonth[] {
    const buckets = new Map<string, number[]>();

    for (const row of sessionRows) {
      const capacity = Number(row.capaciteMax);
      if (!capacity || capacity <= 0) continue;
      const date = new Date(row.dateDebut);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const fill = Math.min(100, (Number(row.inscrits) / capacity) * 100);
      const values = buckets.get(key) ?? [];
      values.push(fill);
      buckets.set(key, values);
    }

    return Array.from(buckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-12)
      .map(([mois, values]) => ({
        mois,
        tauxMoyen: round(average(values), 1),
        nbSessions: values.length,
      }));
  }
}

function average(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
}

function round(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

import { Inject, Injectable } from '@nestjs/common';
import { LessThanOrEqual, MoreThanOrEqual } from 'typeorm';
import { UserRole } from '../../../common/enums';
import type { Formation } from '../../../entities/formation.entity';
import type { Session } from '../../../entities/session.entity';
import type { User } from '../../../entities/user.entity';
import { SESSIONS_REPOSITORY, USERS_REPOSITORY } from './repositories.tokens';

export type CandidateFormateur = {
  id: string;
  nom: string;
  specialites: string[];
};

export type CandidateSlot = {
  id: string;
  dateDebut: string;
  dateFin: string;
  salle: string;
};

export type CandidateSet = {
  formateurs: CandidateFormateur[];
  creneaux: CandidateSlot[];
  capaciteMax: number;
};

const MAX_FORMATEURS = 3;
const MAX_CRENEAUX = 3;
const DEFAULT_ROOMS = ['Salle A', 'Salle B', 'Salle C'];
const DEFAULT_CAPACITY = 20;
const MAX_DURATION_DAYS = 30;
const MAX_PERIOD_DAYS = 400;
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

type UsersRepository = {
  find(options?: unknown): Promise<User[]>;
};

type SessionsRepository = {
  find(options?: unknown): Promise<Session[]>;
};

/**
 * Construit la liste bornée des candidats (formateurs + créneaux) à partir
 * de la base. C'est la seule source de vérité pour le LLM : il ne pourra
 * choisir que parmi ces identifiants.
 */
@Injectable()
export class CandidatesService {
  constructor(
    @Inject(USERS_REPOSITORY) private readonly users: UsersRepository,
    @Inject(SESSIONS_REPOSITORY) private readonly sessions: SessionsRepository,
  ) {}

  async findCandidates(
    formation: Formation,
    periodeDebut: Date,
    periodeFin: Date,
    nbJoursSouhaite?: number,
  ): Promise<CandidateSet> {
    const [formateurs, overlapping] = await Promise.all([
      this.users.find({ where: { role: UserRole.FORMATEUR, isActive: true } }),
      this.sessions.find({
        where: {
          dateDebut: LessThanOrEqual(periodeFin),
          dateFin: MoreThanOrEqual(periodeDebut),
          isCancelled: false,
        },
        relations: { formateurs: true },
      }),
    ]);

    const busyFormateurIds = new Set(
      overlapping.flatMap((session) => (session.formateurs ?? []).map((f) => f.id)),
    );

    const eligible = formateurs
      .filter((f) => this.specialitesCompatibles(f, formation))
      .filter((f) => this.disponible(f, periodeDebut, periodeFin))
      .filter((f) => !busyFormateurIds.has(f.id))
      .map((user) => ({ user, note: Number(user.noteGlobale) || 0 }))
      .sort((a, b) => b.note - a.note || a.user.nom.localeCompare(b.user.nom))
      .slice(0, MAX_FORMATEURS)
      .map(({ user }) => ({
        id: user.id,
        nom: `${user.prenom} ${user.nom}`.trim(),
        specialites: splitSpecialites(user.specialites),
      }));

    const creneaux = this.buildSlots(
      formation,
      overlapping,
      periodeDebut,
      periodeFin,
      nbJoursSouhaite,
    );

    const capacites = creneaux.map((c) => this.roomCapacity(c.salle, overlapping, formation));
    const capaciteMax = capacites.length
      ? Math.max(...capacites)
      : (formation.capaciteMax ?? DEFAULT_CAPACITY);

    return { formateurs: eligible, creneaux, capaciteMax };
  }

  private buildSlots(
    formation: Formation,
    sessions: Session[],
    periodeDebut: Date,
    periodeFin: Date,
    nbJoursSouhaite?: number,
  ): CandidateSlot[] {
    const duration = clamp(nbJoursSouhaite ?? formation.dureeEnJours ?? 1, 1, MAX_DURATION_DAYS);
    const days = workingDays(periodeDebut, periodeFin);
    const rooms = this.knownRooms(sessions);
    const slots: CandidateSlot[] = [];

    for (let start = 0; start + duration <= days.length && slots.length < MAX_CRENEAUX; start += 1) {
      const block = days.slice(start, start + duration);
      const last = slots[slots.length - 1];
      if (last && block[0].getTime() <= new Date(last.dateFin).getTime()) continue;
      const salle = rooms.find((room) => !this.roomBusy(room, block, sessions));
      if (!salle) continue;
      slots.push({
        id: `${isoDate(block[0])}_${isoDate(block[block.length - 1])}`,
        dateDebut: isoDate(block[0]),
        dateFin: isoDate(block[block.length - 1]),
        salle,
      });
    }

    return slots;
  }

  private knownRooms(sessions: Session[]): string[] {
    const rooms = new Set(DEFAULT_ROOMS);
    for (const session of sessions) {
      const salle = session.salle?.trim();
      if (salle) rooms.add(salle);
    }
    return Array.from(rooms);
  }

  private roomBusy(salle: string, block: Date[], sessions: Session[]): boolean {
    const target = salle.trim().toLowerCase();
    const start = block[0].getTime();
    const end = block[block.length - 1].getTime();
    return sessions.some((session) => {
      if ((session.salle ?? '').trim().toLowerCase() !== target) return false;
      return session.dateDebut.getTime() <= end && session.dateFin.getTime() >= start;
    });
  }

  private roomCapacity(salle: string, sessions: Session[], formation: Formation): number {
    const target = salle.trim().toLowerCase();
    const capacities = sessions
      .filter((session) => (session.salle ?? '').trim().toLowerCase() === target)
      .map((session) => session.capaciteMax)
      .filter((capacity): capacity is number => Number(capacity) > 0)
      .map(Number);
    const room = capacities.length ? Math.max(...capacities) : DEFAULT_CAPACITY;
    return Math.min(room, formation.capaciteMax ?? room);
  }

  private specialitesCompatibles(formateur: User, formation: Formation): boolean {
    const specialites = splitSpecialites(formateur.specialites);
    if (!specialites.length) return true;

    const haystack = normalize(
      [formation.titre, formation.categorie, formation.objectifs, formation.programme]
        .filter(Boolean)
        .join(' '),
    );

    return specialites.some((specialite) => {
      const token = normalize(specialite);
      if (token.length < 3) return true;
      if (haystack.includes(token)) return true;
      return token
        .split(/\s+/)
        .filter((word) => word.length >= 4)
        .some((word) => haystack.includes(word.slice(0, 6)));
    });
  }

  private disponible(formateur: User, periodeDebut: Date, periodeFin: Date): boolean {
    const dispos = formateur.disponibilites;
    if (!Array.isArray(dispos) || dispos.length === 0) return true;
    const allowed = new Set(dispos.map((d) => normalize(d.jour)));
    return workingDays(periodeDebut, periodeFin).some((day) =>
      allowed.has(normalize(JOURS[day.getUTCDay()])),
    );
  }
}

function splitSpecialites(value?: string | null): string[] {
  if (!value) return [];
  return value
    .split(/[,;/|]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function workingDays(debut: Date, fin: Date): Date[] {
  const days: Date[] = [];
  const cursor = new Date(
    Date.UTC(debut.getUTCFullYear(), debut.getUTCMonth(), debut.getUTCDate()),
  );
  const end = Date.UTC(fin.getUTCFullYear(), fin.getUTCMonth(), fin.getUTCDate());

  while (cursor.getTime() <= end && days.length < MAX_PERIOD_DAYS) {
    const dayOfWeek = cursor.getUTCDay();
    if (dayOfWeek >= 1 && dayOfWeek <= 5) days.push(new Date(cursor));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return days;
}

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.trunc(value)));
}

export function countWorkingDays(debut: Date, fin: Date): number {
  return workingDays(debut, fin).length;
}

export function earliestEndDate(debut: Date, duration: number): Date | null {
  const horizon = new Date(debut.getTime());
  horizon.setUTCDate(horizon.getUTCDate() + MAX_PERIOD_DAYS);
  const days = workingDays(debut, horizon);
  return days.length >= duration ? days[duration - 1] : null;
}

export function formatFrDate(date: Date): string {
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

/**
 * Utilitaires pour les calendriers (formateur et participant)
 * Centralise les constantes et fonctions communes aux vues calendrier
 */

import type { Session } from "./api/sessions";

/**
 * Palette de couleurs pour distinguer les sessions sur le calendrier
 * Chaque session reçoit une couleur différente (cycle sur la palette)
 */
export const SESSION_COLORS = [
  { color: "#dc2626", bg: "rgba(220, 38, 38, 0.14)" }, // rouge
  { color: "#2563eb", bg: "rgba(37, 99, 235, 0.14)" }, // bleu
  { color: "#16a34a", bg: "rgba(22, 163, 74, 0.14)" }, // vert
  { color: "#ea580c", bg: "rgba(234, 88, 12, 0.14)" }, // orange
  { color: "#7c3aed", bg: "rgba(124, 58, 237, 0.14)" }, // violet
  { color: "#0d9488", bg: "rgba(13, 148, 136, 0.14)" }, // sarcelle
] as const;

/**
 * Retourne la couleur d'une session en fonction de son index
 * @param index - Index de la session
 * @returns Objet contenant la couleur et le background
 */
export function getSessionColor(index: number) {
  return SESSION_COLORS[index % SESSION_COLORS.length];
}

/**
 * Statut d'une session avec label et classe CSS
 */
export interface SessionStatus {
  label: string;
  cls: string;
}

/**
 * Détermine le statut d'une session (annulée, terminée, à venir, en cours)
 * @param session - Session à analyser
 * @returns Objet avec label et classe CSS
 */
export function getSessionStatus(session: Session): SessionStatus {
  if (session.isCancelled) {
    return { label: "Annulée", cls: "bg-destructive/10 text-destructive" };
  }
  if (session.isCompleted) {
    return { label: "Terminée", cls: "bg-muted text-muted-foreground" };
  }
  
  const now = new Date();
  const dateDebut = new Date(session.dateDebut);
  const dateFin = new Date(session.dateFin);
  
  if (dateDebut > now) {
    return { label: "À venir", cls: "bg-primary/10 text-primary" };
  }
  if (dateFin >= now) {
    return { label: "En cours", cls: "bg-sky/20 text-primary" };
  }
  
  return { label: "Passée", cls: "bg-muted text-muted-foreground" };
}

/**
 * Filtre les sessions pour une date donnée
 * @param sessions - Liste de toutes les sessions
 * @param date - Date à filtrer
 * @returns Sessions du jour triées par heure de début
 */
export function getSessionsForDate(sessions: Session[], date: Date): Session[] {
  return sessions
    .filter((s) => {
      const sd = new Date(s.dateDebut);
      return (
        sd.getFullYear() === date.getFullYear() &&
        sd.getMonth() === date.getMonth() &&
        sd.getDate() === date.getDate()
      );
    })
    .sort((a, b) => new Date(a.dateDebut).getTime() - new Date(b.dateDebut).getTime());
}

/**
 * Trouve la prochaine session à venir
 * @param sessions - Liste de toutes les sessions
 * @returns Prochaine session ou null
 */
export function getNextSession(sessions: Session[]): Session | null {
  const now = new Date();
  const futureSessions = sessions
    .filter((s) => new Date(s.dateDebut) > now && !s.isCancelled)
    .sort((a, b) => new Date(a.dateDebut).getTime() - new Date(b.dateDebut).getTime());
  
  return futureSessions[0] || null;
}

/**
 * Regroupe les sessions par date (pour affichage calendrier)
 * @param sessions - Liste de toutes les sessions
 * @returns Map avec les dates en clé et les sessions en valeur
 */
export function groupSessionsByDate(sessions: Session[]): Map<string, Session[]> {
  const grouped = new Map<string, Session[]>();
  
  sessions.forEach((session) => {
    const date = new Date(session.dateDebut).toISOString().split("T")[0];
    const existing = grouped.get(date) || [];
    grouped.set(date, [...existing, session]);
  });
  
  return grouped;
}

/**
 * Calcule le taux de remplissage d'une session
 * @param session - Session à analyser
 * @returns Pourcentage de remplissage (0-100)
 */
export function getSessionFillRate(session: Session): number {
  if (!session.capaciteMax || session.capaciteMax === 0) return 0;
  return Math.round((session.nombreParticipants / session.capaciteMax) * 100);
}

/**
 * Vérifie si une session est complète
 * @param session - Session à vérifier
 * @returns true si la session est complète
 */
export function isSessionFull(session: Session): boolean {
  if (!session.capaciteMax) return false;
  return session.nombreParticipants >= session.capaciteMax;
}

/**
 * Calcule les places restantes pour une session
 * @param session - Session à analyser
 * @returns Nombre de places restantes ou null si capacité illimitée
 */
export function getRemainingSeats(session: Session): number | null {
  if (!session.capaciteMax) return null;
  return Math.max(0, session.capaciteMax - session.nombreParticipants);
}

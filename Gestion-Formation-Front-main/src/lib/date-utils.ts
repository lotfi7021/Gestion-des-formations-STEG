/**
 * Utilitaires de formatage de dates pour l'application
 * Centralise les formats de date utilisés dans tout le projet
 */

/**
 * Formate une date en français avec le format jour/mois/année
 * @param value - Date à formater (string ou Date)
 * @param options - Options de formatage optionnelles
 * @returns Date formatée en français
 * @example formatDate("2026-12-04") => "4 déc. 2026"
 */
export function formatDate(
  value: string | Date,
  options?: Intl.DateTimeFormatOptions,
): string {
  const defaultOptions: Intl.DateTimeFormatOptions = {
    day: "2-digit",
    month: "short",
    year: "numeric",
  };

  return new Date(value).toLocaleDateString("fr-FR", options || defaultOptions);
}

/**
 * Formate une date avec le jour de la semaine complet
 * @param value - Date à formater
 * @returns Date formatée avec jour de la semaine
 * @example formatDateLong("2026-12-04") => "vendredi 4 décembre 2026"
 */
export function formatDateLong(value: string | Date): string {
  return new Date(value).toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/**
 * Formate l'heure d'une session (HH:mm)
 * Utilise la valeur string si disponible, sinon extrait l'heure de la date
 * @param value - Heure au format string (HH:mm:ss) ou null
 * @param fallback - Date de secours si value est null
 * @returns Heure au format HH:mm
 * @example formatSessionTime("14:30:00", new Date()) => "14:30"
 * @example formatSessionTime(null, new Date("2026-12-04T14:30:00")) => "14:30"
 */
export function formatSessionTime(
  value: string | null | undefined,
  fallback: string | Date,
): string {
  if (value) {
    return value.slice(0, 5); // Prend seulement HH:mm depuis HH:mm:ss
  }
  const date = new Date(fallback);
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

/**
 * Formate une date en ISO pour les inputs de type date
 * @param value - Date à formater
 * @returns Date au format YYYY-MM-DD
 * @example formatDateISO(new Date("2026-12-04")) => "2026-12-04"
 */
export function formatDateISO(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return date.toISOString().split("T")[0];
}

/**
 * Vérifie si une date est dans le passé
 * @param value - Date à vérifier
 * @returns true si la date est passée
 */
export function isPast(value: string | Date): boolean {
  return new Date(value) < new Date();
}

/**
 * Vérifie si une date est dans le futur
 * @param value - Date à vérifier
 * @returns true si la date est future
 */
export function isFuture(value: string | Date): boolean {
  return new Date(value) > new Date();
}

/**
 * Vérifie si une date est aujourd'hui
 * @param value - Date à vérifier
 * @returns true si la date est aujourd'hui
 */
export function isToday(value: string | Date): boolean {
  const date = new Date(value);
  const today = new Date();
  return (
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear()
  );
}

/**
 * Vérifie si deux dates sont le même jour
 * @param date1 - Première date
 * @param date2 - Deuxième date
 * @returns true si les dates sont le même jour
 */
export function isSameDay(date1: string | Date, date2: string | Date): boolean {
  const d1 = new Date(date1);
  const d2 = new Date(date2);
  return (
    d1.getDate() === d2.getDate() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getFullYear() === d2.getFullYear()
  );
}

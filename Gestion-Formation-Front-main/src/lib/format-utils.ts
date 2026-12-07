/**
 * Utilitaires de formatage pour l'application
 * Centralise les fonctions de formatage utilisées dans tout le projet
 */

/**
 * Formate un nombre avec le format français
 * @param value - Nombre à formater
 * @param digits - Nombre de décimales (par défaut 1)
 * @returns Nombre formaté en français
 * @example formatNumber(1234.56, 2) => "1 234,56"
 */
export function formatNumber(value: number, digits = 1): string {
  return value.toLocaleString("fr-FR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

/**
 * Formate un prix en dinars tunisiens
 * @param value - Montant à formater
 * @param showCurrency - Afficher le symbole TND (par défaut true)
 * @returns Prix formaté
 * @example formatPrice(1234.56) => "1 234,56 TND"
 * @example formatPrice(1234.56, false) => "1 234,56"
 */
export function formatPrice(value: number, showCurrency = true): string {
  const formatted = formatNumber(value, 2);
  return showCurrency ? `${formatted} TND` : formatted;
}

/**
 * Formate un pourcentage
 * @param value - Valeur entre 0 et 100
 * @param digits - Nombre de décimales (par défaut 0)
 * @returns Pourcentage formaté
 * @example formatPercentage(45.6789, 2) => "45,68%"
 */
export function formatPercentage(value: number, digits = 0): string {
  return `${formatNumber(value, digits)}%`;
}

/**
 * Tronque un texte à une longueur maximale
 * @param text - Texte à tronquer
 * @param maxLength - Longueur maximale
 * @param suffix - Suffixe à ajouter (par défaut "...")
 * @returns Texte tronqué
 * @example truncate("Texte très long", 10) => "Texte très..."
 */
export function truncate(text: string, maxLength: number, suffix = "..."): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - suffix.length) + suffix;
}

/**
 * Capitalise la première lettre d'une chaîne
 * @param text - Texte à capitaliser
 * @returns Texte avec première lettre en majuscule
 * @example capitalize("bonjour") => "Bonjour"
 */
export function capitalize(text: string): string {
  if (!text) return text;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * Formate un nom complet (prénom + nom)
 * @param prenom - Prénom
 * @param nom - Nom
 * @returns Nom complet formaté
 * @example formatFullName("Jean", "DUPONT") => "Jean Dupont"
 */
export function formatFullName(prenom?: string, nom?: string): string {
  const p = prenom ? capitalize(prenom.toLowerCase()) : "";
  const n = nom ? capitalize(nom.toLowerCase()) : "";
  return [p, n].filter(Boolean).join(" ") || "Utilisateur";
}

/**
 * Génère des initiales à partir d'un nom
 * @param prenom - Prénom
 * @param nom - Nom
 * @returns Initiales (2 lettres maximum)
 * @example getInitials("Jean", "DUPONT") => "JD"
 */
export function getInitials(prenom?: string, nom?: string): string {
  const p = prenom?.charAt(0).toUpperCase() || "";
  const n = nom?.charAt(0).toUpperCase() || "";
  return p + n || "??";
}

/**
 * Formate une durée en jours
 * @param days - Nombre de jours
 * @returns Durée formatée
 * @example formatDuration(1) => "1 jour"
 * @example formatDuration(5) => "5 jours"
 */
export function formatDuration(days: number): string {
  return `${days} jour${days > 1 ? "s" : ""}`;
}

/**
 * Formate une capacité ou un nombre de participants
 * @param current - Nombre actuel
 * @param max - Nombre maximum (optionnel)
 * @returns Capacité formatée
 * @example formatCapacity(15, 20) => "15/20"
 * @example formatCapacity(15) => "15"
 */
export function formatCapacity(current: number, max?: number): string {
  if (max) return `${current}/${max}`;
  return String(current);
}

/**
 * Calcule le pourcentage de remplissage
 * @param current - Nombre actuel
 * @param max - Nombre maximum
 * @returns Pourcentage (0-100)
 * @example getFillRate(15, 20) => 75
 */
export function getFillRate(current: number, max: number): number {
  if (max === 0) return 0;
  return Math.round((current / max) * 100);
}

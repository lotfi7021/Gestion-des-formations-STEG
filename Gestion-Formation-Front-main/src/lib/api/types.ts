/**
 * Types de référence partagés entre les modules API.
 * Représentent les entités renvoyées par le backend, éventuellement
 * partiellement peuplées (relations imbriquées).
 */

export type FormationRef = {
  id: string;
  titre: string;
  description?: string | null;
  objectifs?: string | null;
  prerequis?: string | null;
  categorie?: string | null;
  tarif?: number | null;
  type?: string;
  programme?: string | null;
  dureeEnHeures?: number | null;
  dureeEnJours?: number | null;
  capaciteMax?: number | null;
  imageUrl?: string | null;
  supportsFormation?: { nom: string; url: string; type: string; sessionId?: string }[];
};

export type UserRef = {
  id: string;
  prenom: string;
  nom: string;
  email: string;
  role?: string;
  telephone?: string | null;
  poste?: string | null;
  departement?: string | null;
  directionText?: string | null;
  identifiant?: string | null;
  isActive?: boolean;
  avatarUrl?: string | null;
  username?: string | null;
  createdAt?: string;
};

export type SessionRef = {
  id: string;
  dateDebut: string;
  dateFin: string;
  lieu?: string | null;
  salle?: string | null;
  capaciteMax?: number | null;
  isCompleted?: boolean;
  isCancelled?: boolean;
  formation?: FormationRef;
  /** Relations présentes uniquement quand le backend les peuple.
   *  Les employés STEG font partie des participants (users role=employe). */
  participants?: UserRef[];
  formateurs?: UserRef[];
};

// ── Copilote de planification ────────────────────────────────────────────

export type PlanningCopilotRequest = {
  formationId: string;
  periodeDebut: string;
  periodeFin: string;
  nbJoursSouhaite?: number;
  entrepriseId?: string;
};

export type CopilotProgrammeDay = {
  jour: number;
  titre: string;
  contenu: string;
};

export type CopilotJustifications = {
  formateur: string;
  dates: string;
  capacite: string;
  programme: string;
};

export type CopilotAlternative = {
  formateurId: string;
  creneauId: string;
  raison: string;
};

export type CopilotProposal = {
  formateurId: string;
  formateurNom: string;
  creneauId: string;
  dateDebut: string;
  dateFin: string;
  salle: string;
  dureeJours: number;
  capacite: number;
  programmeAdapte: CopilotProgrammeDay[];
  justifications: CopilotJustifications;
  alternatives: CopilotAlternative[];
  risques: string[];
};

export type CopilotFormateurCandidat = {
  id: string;
  nom: string;
  specialites: string[];
};

export type CopilotCreneauCandidat = {
  id: string;
  dateDebut: string;
  dateFin: string;
  salle: string;
};

export type CopilotFormateurStat = {
  formateurId: string;
  nom: string;
  moyenne: number;
  nbSessions: number;
};

export type CopilotStats = {
  nbSessions: number;
  tauxRemplissageMoyen: number;
  noteMoyenne: number;
  nbEvaluations: number;
  noteParFormateur: CopilotFormateurStat[];
  dureeMoyenneJours: number;
  capaciteMediane: number;
  remplissageParMois: { mois: string; tauxMoyen: number; nbSessions: number }[];
  tauxAbsenceMoyen: number;
};

export type CopilotSource = {
  texte: string;
  note: number;
  formationTitre: string;
  sessionId: string;
};

export type CopilotProposeResult = {
  proposition: CopilotProposal;
  stats: CopilotStats;
  formateursCandidats: CopilotFormateurCandidat[];
  creneauxCandidats: CopilotCreneauCandidat[];
  sources: CopilotSource[];
  capaciteMax: number;
};

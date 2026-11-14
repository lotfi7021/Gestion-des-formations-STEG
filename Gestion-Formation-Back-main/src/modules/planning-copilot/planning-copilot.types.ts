import type { CandidateFormateur, CandidateSlot } from './context/candidates.service';
import type { HistoryStats } from './context/history.service';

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

export type CopilotSource = {
  texte: string;
  note: number;
  formationTitre: string;
  sessionId: string;
};

export type CopilotProposeResult = {
  proposition: CopilotProposal;
  stats: HistoryStats;
  formateursCandidats: CandidateFormateur[];
  creneauxCandidats: CandidateSlot[];
  sources: CopilotSource[];
  capaciteMax: number;
};

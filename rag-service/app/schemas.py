from typing import Optional
from pydantic import BaseModel, Field


# ---------- Indexation ----------
class EvaluationDoc(BaseModel):
    id: str
    texte: str
    note: float
    formation_id: str
    formation_titre: str
    formation_type: str
    session_id: str
    formateur_id: Optional[str] = None


class IndexRequest(BaseModel):
    evaluations: list[EvaluationDoc]


# ---------- Proposition : entrées ----------
class FormationCtx(BaseModel):
    id: str
    titre: str
    objectifs: str = ""
    type: str
    programme: str = ""


class FormateurCandidat(BaseModel):
    id: str
    nom: str
    specialites: list[str] = []


class CreneauCandidat(BaseModel):
    id: str
    date_debut: str
    date_fin: str
    salle: Optional[str] = None


class ProposeRequest(BaseModel):
    formation: FormationCtx
    stats: dict
    formateurs: list[FormateurCandidat] = Field(min_length=1)
    creneaux: list[CreneauCandidat] = Field(min_length=1)
    capacite_max: int = Field(ge=1)
    nb_jours_souhaite: Optional[int] = Field(default=None, ge=1)


# ---------- Proposition : sortie du LLM ----------
class JourProgramme(BaseModel):
    jour: int = Field(ge=1)
    titre: str
    contenu: str


class Justifications(BaseModel):
    formateur: str
    dates: str
    capacite: str
    programme: str


class Alternative(BaseModel):
    formateur_id: str
    creneau_id: str
    raison: str


class Proposal(BaseModel):
    formateur_id: str
    creneau_id: str
    duree_jours: int = Field(ge=1, le=30)
    capacite: int = Field(ge=1, le=100)
    programme_adapte: list[JourProgramme]
    justifications: Justifications
    alternatives: list[Alternative] = Field(default_factory=list, max_length=3)
    risques: list[str] = Field(default_factory=list)


class Source(BaseModel):
    texte: str
    note: float
    formation_titre: str
    session_id: str


class ProposeResponse(BaseModel):
    proposition: Proposal
    sources: list[Source]

import os
import sys
import tempfile
import types

# --- Variables d'environnement factices AVANT tout import de l'app ---
os.environ.setdefault("GROQ_API_KEY", "test-groq-key")
os.environ.setdefault("RAG_API_KEY", "test-rag-key")
os.environ.setdefault("CHROMA_PATH", tempfile.mkdtemp(prefix="chroma-test-"))
os.environ.setdefault("EMBEDDING_MODEL", "test-embedding-model")

# --- Sentence-Transformers est lourd à charger : stub minimal pour les tests ---
try:  # pragma: no cover - dépend de l'environnement
    import sentence_transformers  # noqa: F401
except ImportError:  # pragma: no cover
    fake = types.ModuleType("sentence_transformers")

    class SentenceTransformer:  # noqa: D401
        def __init__(self, name: str) -> None:
            self.name = name

        def encode(self, texts, normalize_embeddings=True):
            return [[0.0, 0.0, 0.1] for _ in texts]

    fake.SentenceTransformer = SentenceTransformer
    sys.modules["sentence_transformers"] = fake

import pytest

from app.schemas import CreneauCandidat, FormationCtx, FormateurCandidat, ProposeRequest


@pytest.fixture
def propose_request() -> ProposeRequest:
    return ProposeRequest(
        formation=FormationCtx(
            id="f1",
            titre="Habilitations électriques B2V",
            objectifs="Sécuriser les interventions électriques",
            type="catalogue",
            programme="Jour 1 : théorie. Jour 2 : pratique.",
        ),
        stats={
            "nbSessions": 6,
            "tauxRemplissageMoyen": 72.5,
            "noteMoyenne": 4.5,
            "dureeMoyenneJours": 2,
            "capaciteMediane": 20,
        },
        formateurs=[
            FormateurCandidat(id="fo1", nom="Ahmed Ben Salah", specialites=["Électricité"]),
            FormateurCandidat(id="fo2", nom="Sara Trabelsi", specialites=["Sécurité"]),
        ],
        creneaux=[
            CreneauCandidat(
                id="2026-12-08_2026-12-09",
                date_debut="2026-12-08",
                date_fin="2026-12-09",
                salle="Salle A",
            )
        ],
        capacite_max=20,
        nb_jours_souhaite=2,
    )

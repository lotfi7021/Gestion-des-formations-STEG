import uuid

import chromadb
import pytest

from app import vector_store
from app.schemas import EvaluationDoc


def _doc(eval_id, texte, formation_id, formation_type, note=4.0):
    return EvaluationDoc(
        id=eval_id,
        texte=texte,
        note=note,
        formation_id=formation_id,
        formation_titre=f"Formation {formation_id}",
        formation_type=formation_type,
        session_id=f"session-{eval_id}",
        formateur_id="fo1",
    )


@pytest.fixture
def store(monkeypatch):
    client = chromadb.EphemeralClient()
    collection = client.get_or_create_collection(
        name=f"evaluations_test_{uuid.uuid4().hex}",
        metadata={"hnsw:space": "cosine"},
    )
    monkeypatch.setattr(vector_store, "_collection", collection)

    def fake_embed(texts: list[str]) -> list[list[float]]:
        return [
            [
                float("électrique" in t.lower()),
                float("sécurité" in t.lower()),
                0.1,
            ]
            for t in texts
        ]

    monkeypatch.setattr(vector_store, "embed", fake_embed)
    return collection


def test_upsert_ignore_les_textes_vides(store):
    assert vector_store.upsert_evaluations([_doc("e0", "   ", "f1", "catalogue")]) == 0
    assert store.count() == 0

    docs = [
        _doc("e1", "Trop de théorie sur l'électrique", "f1", "catalogue"),
        _doc("e2", "Excellent formateur, supports clairs", "f1", "catalogue"),
        _doc("e3", "Bonne sécurité industrielle", "f2", "catalogue"),
        _doc("e4", "Formation intra correcte", "f3", "intra"),
    ]
    assert vector_store.upsert_evaluations(docs) == 4
    assert store.count() == 4


def test_search_retourne_meme_formation_ou_meme_type(store):
    vector_store.upsert_evaluations(
        [
            _doc("e1", "Trop de théorie sur l'électrique", "f1", "catalogue"),
            _doc("e2", "Excellent formateur, supports clairs", "f1", "catalogue"),
            _doc("e3", "Bonne sécurité industrielle", "f2", "catalogue"),
            _doc("e4", "Formation intra correcte", "f3", "intra"),
        ]
    )

    sources = vector_store.search_comments("électrique", "f1", "catalogue", k=8)
    textes = {s.texte for s in sources}

    assert textes == {
        "Trop de théorie sur l'électrique",
        "Excellent formateur, supports clairs",
        "Bonne sécurité industrielle",
    }
    assert "Formation intra correcte" not in textes
    assert all(0 <= s.note <= 5 for s in sources)


def test_search_sur_collection_vide(store):
    assert vector_store.search_comments("électrique", "f1", "catalogue") == []


def test_delete_evaluation(store):
    vector_store.upsert_evaluations([_doc("e1", "Commentaire à supprimer", "f1", "catalogue")])
    vector_store.delete_evaluation("e1")
    assert store.count() == 0

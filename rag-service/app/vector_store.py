import chromadb

from .config import settings
from .embeddings import embed
from .schemas import EvaluationDoc, Source

_client = chromadb.PersistentClient(path=settings.chroma_path)
_collection = _client.get_or_create_collection(
    name="evaluations",
    metadata={"hnsw:space": "cosine"},
)


def upsert_evaluations(docs: list[EvaluationDoc]) -> int:
    docs = [d for d in docs if d.texte and d.texte.strip()]
    if not docs:
        return 0
    _collection.upsert(
        ids=[d.id for d in docs],
        documents=[d.texte for d in docs],
        embeddings=embed([d.texte for d in docs]),
        metadatas=[
            {
                "note": d.note,
                "formation_id": d.formation_id,
                "formation_titre": d.formation_titre,
                "formation_type": d.formation_type,
                "session_id": d.session_id,
                "formateur_id": d.formateur_id or "",
            }
            for d in docs
        ],
    )
    return len(docs)


def delete_evaluation(eval_id: str) -> None:
    _collection.delete(ids=[eval_id])


def search_comments(query: str, formation_id: str, formation_type: str, k: int = 8) -> list[Source]:
    """Commentaires de la même formation OU des formations de même type."""
    if _collection.count() == 0:
        return []
    res = _collection.query(
        query_embeddings=embed([query]),
        n_results=k,
        where={"$or": [{"formation_id": formation_id}, {"formation_type": formation_type}]},
    )
    if not res["documents"] or not res["documents"][0]:
        return []
    return [
        Source(
            texte=doc,
            note=meta["note"],
            formation_titre=meta["formation_titre"],
            session_id=meta["session_id"],
        )
        for doc, meta in zip(res["documents"][0], res["metadatas"][0])
    ]

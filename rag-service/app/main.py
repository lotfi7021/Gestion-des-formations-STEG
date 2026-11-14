from fastapi import Depends, FastAPI, Header, HTTPException

from .config import settings
from .proposal import ProposalError, propose
from .schemas import IndexRequest, ProposeRequest, ProposeResponse
from .vector_store import delete_evaluation, upsert_evaluations

app = FastAPI(title="STEG RAG Service")


def require_api_key(x_api_key: str = Header(default="")) -> None:
    if x_api_key != settings.rag_api_key:
        raise HTTPException(status_code=401, detail="Clé API invalide")


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}


@app.post("/index/evaluations", dependencies=[Depends(require_api_key)])
def index_evaluations(body: IndexRequest) -> dict:
    return {"indexed": upsert_evaluations(body.evaluations)}


@app.delete("/index/evaluations/{eval_id}", dependencies=[Depends(require_api_key)])
def remove_evaluation(eval_id: str) -> dict:
    delete_evaluation(eval_id)
    return {"deleted": eval_id}


@app.post("/propose", response_model=ProposeResponse, dependencies=[Depends(require_api_key)])
def propose_session(body: ProposeRequest) -> ProposeResponse:
    try:
        return propose(body)
    except ProposalError as exc:
        raise HTTPException(status_code=422, detail=f"Proposition invalide : {exc}")

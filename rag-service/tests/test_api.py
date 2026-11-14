from fastapi.testclient import TestClient

from app import main as main_module
from app.config import settings
from app.main import app
from app.proposal import ProposalError

client = TestClient(app)

PROPOSE_PAYLOAD = {
    "formation": {
        "id": "f1",
        "titre": "Habilitations électriques B2V",
        "objectifs": "Sécurité",
        "type": "catalogue",
        "programme": "",
    },
    "stats": {"nbSessions": 3, "noteMoyenne": 4.5},
    "formateurs": [{"id": "fo1", "nom": "Ahmed", "specialites": ["Électricité"]}],
    "creneaux": [
        {
            "id": "2026-12-08_2026-12-09",
            "date_debut": "2026-12-08",
            "date_fin": "2026-12-09",
            "salle": "Salle A",
        }
    ],
    "capacite_max": 20,
    "nb_jours_souhaite": 2,
}


def test_health():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}


def test_index_sans_cle_api_renvoie_401():
    res = client.post("/index/evaluations", json={"evaluations": []})
    assert res.status_code == 401


def test_propose_sans_cle_api_renvoie_401():
    res = client.post("/propose", json=PROPOSE_PAYLOAD)
    assert res.status_code == 401


def test_propose_erreur_metier_renvoie_422(monkeypatch):
    def boom(_body):
        raise ProposalError("formateur_id hors candidats")

    monkeypatch.setattr(main_module, "propose", boom)

    res = client.post(
        "/propose",
        json=PROPOSE_PAYLOAD,
        headers={"X-Api-Key": settings.rag_api_key},
    )
    assert res.status_code == 422
    assert "Proposition invalide" in res.json()["detail"]

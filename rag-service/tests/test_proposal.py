import json

import pytest

from app import proposal as proposal_module
from app.proposal import ProposalError, check_business_rules, propose
from app.schemas import Proposal

VALID_PROPOSAL = {
    "formateur_id": "fo1",
    "creneau_id": "2026-12-08_2026-12-09",
    "duree_jours": 2,
    "capacite": 18,
    "programme_adapte": [
        {"jour": 1, "titre": "Théorie", "contenu": "Rappels normes"},
        {"jour": 2, "titre": "Pratique", "contenu": "Exercices sur site"},
    ],
    "justifications": {
        "formateur": "Note moyenne 4,7/5 sur 3 sessions",
        "dates": "Période la plus demandeuse, 72,5% de remplissage",
        "capacite": "18 places, proche de la médiane de 20",
        "programme": "Rééquilibrage pratique demandé dans 2 commentaires",
    },
    "alternatives": [{"formateur_id": "fo2", "creneau_id": "2026-12-08_2026-12-09", "raison": "Autre profil"}],
    "risques": ["Disponibilité de la salle à confirmer"],
}


@pytest.fixture(autouse=True)
def _no_rag(monkeypatch):
    monkeypatch.setattr(proposal_module, "search_comments", lambda *a, **k: [])


def _valid(propose_request):
    return Proposal.model_validate(VALID_PROPOSAL)


def test_check_business_rules_accepte_une_proposition_valide(propose_request):
    assert check_business_rules(_valid(propose_request), propose_request) is None


def test_rejette_formateur_hors_liste(propose_request):
    p = _valid(propose_request)
    p.formateur_id = "inconnu"
    assert check_business_rules(p, propose_request) == "formateur_id hors candidats"


def test_rejette_creneau_hors_liste(propose_request):
    p = _valid(propose_request)
    p.creneau_id = "inconnu"
    assert check_business_rules(p, propose_request) == "creneau_id hors candidats"


def test_rejette_capacite_superieure(propose_request):
    p = _valid(propose_request)
    p.capacite = 50
    assert check_business_rules(p, propose_request) == "capacité supérieure à la capacité maximale"


def test_rejette_alternative_hors_liste(propose_request):
    p = _valid(propose_request)
    p.alternatives[0].formateur_id = "inconnu"
    assert check_business_rules(p, propose_request) == "alternative hors candidats"


def test_propose_retente_puis_leve_sur_json_invalide(propose_request, monkeypatch):
    calls = {"n": 0}

    def fake_generate(prompt: str) -> str:
        calls["n"] += 1
        return "ceci n'est pas du json"

    monkeypatch.setattr(proposal_module, "generate_json", fake_generate)

    with pytest.raises(ProposalError):
        propose(propose_request)
    assert calls["n"] == 2  # 1 essai + 1 retry


def test_propose_retente_puis_leve_si_hors_liste(propose_request, monkeypatch):
    calls = {"n": 0}

    def fake_generate(prompt: str) -> str:
        calls["n"] += 1
        bad = dict(VALID_PROPOSAL, formateur_id="inconnu")
        return json.dumps(bad)

    monkeypatch.setattr(proposal_module, "generate_json", fake_generate)

    with pytest.raises(ProposalError, match="hors candidats"):
        propose(propose_request)
    assert calls["n"] == 2


def test_propose_reussit_au_second_essai(propose_request, monkeypatch):
    responses = iter(["pas du json", json.dumps(VALID_PROPOSAL)])

    monkeypatch.setattr(proposal_module, "generate_json", lambda prompt: next(responses))

    result = propose(propose_request)
    assert result.proposition.formateur_id == "fo1"
    assert result.proposition.capacite == 18
    assert result.sources == []

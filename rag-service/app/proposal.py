import json

from pydantic import ValidationError

from .llm import generate_json
from .prompt import build_prompt
from .schemas import Proposal, ProposeRequest, ProposeResponse
from .vector_store import search_comments


class ProposalError(Exception):
    pass


def check_business_rules(p: Proposal, req: ProposeRequest) -> str | None:
    formateurs = {f.id for f in req.formateurs}
    creneaux = {c.id for c in req.creneaux}
    if p.formateur_id not in formateurs:
        return "formateur_id hors candidats"
    if p.creneau_id not in creneaux:
        return "creneau_id hors candidats"
    if p.capacite > req.capacite_max:
        return "capacité supérieure à la capacité maximale"
    for alt in p.alternatives:
        if alt.formateur_id not in formateurs or alt.creneau_id not in creneaux:
            return "alternative hors candidats"
    return None


def propose(req: ProposeRequest) -> ProposeResponse:
    query = f"{req.formation.titre}. {req.formation.objectifs}"
    sources = search_comments(query, req.formation.id, req.formation.type, k=8)
    prompt = build_prompt(req, sources)

    last_error = "inconnue"
    for _ in range(2):  # 1 essai + 1 retry
        raw = generate_json(prompt)
        try:
            proposal = Proposal.model_validate(json.loads(raw))
        except (json.JSONDecodeError, ValidationError) as exc:
            last_error = f"JSON invalide : {exc}"
            continue
        error = check_business_rules(proposal, req)
        if error is None:
            return ProposeResponse(proposition=proposal, sources=sources)
        last_error = error

    raise ProposalError(last_error)

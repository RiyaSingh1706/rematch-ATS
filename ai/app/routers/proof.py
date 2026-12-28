from fastapi import APIRouter

from app.agents.evidence_reader import find_evidence
from app.schemas.evidence import Evidence, EvidenceRequest

router = APIRouter()


@router.post("/evidence")
async def evidence(request: EvidenceRequest) -> Evidence:
    return await find_evidence(request)

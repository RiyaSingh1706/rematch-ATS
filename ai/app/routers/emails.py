from fastapi import APIRouter

from app.agents.claim_checker import check_claims
from app.agents.outreach_writer import write_outreach
from app.schemas.outreach import CheckRequest, ClaimCheck, DraftRequest, Drafts

router = APIRouter(prefix="/outreach")


@router.post("/draft")
async def draft(request: DraftRequest) -> Drafts:
    return await write_outreach(request)


@router.post("/check")
async def check(request: CheckRequest) -> ClaimCheck:
    return await check_claims(request)

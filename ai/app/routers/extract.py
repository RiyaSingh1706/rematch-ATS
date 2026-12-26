from fastapi import APIRouter

from app.agents.blocker import suggest_blocker
from app.agents.resume import extract_resume
from app.schemas.blocker import BlockerRequest, SuggestedBlocker
from app.schemas.resume import ResumeProfile, ResumeRequest

router = APIRouter(prefix="/extract")


@router.post("/resume")
async def resume(request: ResumeRequest) -> ResumeProfile:
    return await extract_resume(request.text)


@router.post("/blocker")
async def blocker(request: BlockerRequest) -> SuggestedBlocker:
    return await suggest_blocker(request)

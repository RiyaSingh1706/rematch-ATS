from fastapi import APIRouter

from app.agents.blocker import suggest_blocker
from app.agents.job_reader import read_job_description
from app.agents.resume import extract_resume
from app.schemas.blocker import BlockerRequest, SuggestedBlocker
from app.schemas.job_description import JobDescription, JobDescriptionRequest
from app.schemas.resume import ResumeProfile, ResumeRequest

router = APIRouter(prefix="/extract")


@router.post("/resume")
async def resume(request: ResumeRequest) -> ResumeProfile:
    return await extract_resume(request.text)


@router.post("/blocker")
async def blocker(request: BlockerRequest) -> SuggestedBlocker:
    return await suggest_blocker(request)


@router.post("/job")
async def job(request: JobDescriptionRequest) -> JobDescription:
    return await read_job_description(request.text)

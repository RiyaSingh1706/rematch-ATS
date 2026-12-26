from typing import Literal

from pydantic import BaseModel, Field

BlockerType = Literal[
    "runner_up",
    "role_closed",
    "no_response",
    "skill_gap",
    "experience_gap",
    "compensation",
    "location",
    "notice_period",
    "candidate_withdrew",
    "performance",
    "conduct",
    "unknown",
]


class BlockerRequest(BaseModel):
    job_title: str = Field(min_length=1, max_length=200)
    stage: str = Field(max_length=40)
    outcome: str = Field(max_length=40)
    notes: str = Field(min_length=1, max_length=5_000)


class SuggestedBlocker(BaseModel):
    type: BlockerType
    detail: str = Field(description="One short, neutral sentence that explains the reason")
    skill: str | None = Field(description="Only for skill_gap: the one skill that was missing")
    quote: str = Field(description="The part of the notes that shows the reason, copied exactly")

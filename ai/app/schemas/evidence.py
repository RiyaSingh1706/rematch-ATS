from typing import Annotated, Literal

from pydantic import BaseModel, Field

ShortId = Annotated[str, Field(min_length=1, max_length=20)]


class RequirementToCheck(BaseModel):
    id: ShortId
    label: str = Field(min_length=1, max_length=300)


class CandidateToCheck(BaseModel):
    id: ShortId
    text: str = Field(min_length=1, max_length=10_000)


class EvidenceRequest(BaseModel):
    requirements: list[RequirementToCheck] = Field(min_length=1, max_length=40)
    candidates: list[CandidateToCheck] = Field(min_length=1, max_length=5)


class Verdict(BaseModel):
    requirement_id: str
    verdict: Literal["met", "adjacent", "not_evidenced"]
    quote: str = Field(description="One line of this candidate's text, copied exactly. Empty for not_evidenced")


class CandidateEvidence(BaseModel):
    candidate_id: str
    verdicts: list[Verdict] = Field(description="Exactly one for each requirement")


class Evidence(BaseModel):
    candidates: list[CandidateEvidence]

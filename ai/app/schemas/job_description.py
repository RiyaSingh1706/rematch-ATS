from typing import Literal

from pydantic import BaseModel, Field


class JobDescriptionRequest(BaseModel):
    text: str = Field(min_length=1, max_length=20_000)


class JobRequirement(BaseModel):
    label: str = Field(description="The requirement in a few plain words, such as Builds APIs with Node.js")
    skill: str | None = Field(description="The one skill it is about, such as Node.js. Null when it is not a skill")
    kind: Literal["must", "nice"]
    weight: int = Field(ge=1, le=3, description="3 is central to the role, 2 is normal, 1 is minor")
    quote: str = Field(description="The words in the text that ask for this, copied exactly")


class JobDescription(BaseModel):
    is_job_description: bool = Field(description="False when the text does not describe a job")
    title: str | None
    department: str | None
    location: str | None = Field(description="City only")
    work_mode: Literal["onsite", "hybrid", "remote"] | None
    min_years: float | None = Field(description="Years of experience asked for")
    max_years: float | None
    pay_min: float | None = Field(description="Lowest pay for a year as a full number: 18 LPA is 1800000, 90k is 90000")
    pay_max: float | None
    currency: str | None = Field(description="Three letters, such as INR or USD")
    requirements: list[JobRequirement]

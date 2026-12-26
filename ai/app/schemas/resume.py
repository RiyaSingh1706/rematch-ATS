from pydantic import BaseModel, Field


class ResumeRequest(BaseModel):
    text: str = Field(min_length=1, max_length=60_000)


class ResumeSkill(BaseModel):
    name: str = Field(description="The skill as the resume writes it, such as React or User Research")
    quote: str = Field(description="One sentence or line copied exactly from the resume that shows this skill")


class ResumeJob(BaseModel):
    title: str
    company: str
    start: str | None = Field(description="YYYY-MM, or YYYY when the month is not given")
    end: str | None = Field(description="YYYY-MM or YYYY. Null when this is the current job")
    is_current: bool
    highlights: list[str] = Field(description="Lines about this job, copied exactly from the resume")


class ResumeProfile(BaseModel):
    is_resume: bool = Field(description="False when the text is not a resume or CV")
    name: str | None
    email: str | None
    phone: str | None
    location: str | None = Field(description="City only")
    current_title: str | None = Field(description="The most recent job title")
    summary: str = Field(description="One or two plain sentences about their work, using only facts in the resume")
    skills: list[ResumeSkill]
    experience: list[ResumeJob] = Field(description="Newest job first")
    education: list[str] = Field(description="One line for each degree: degree, school, year")

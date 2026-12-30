from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.evidence import ShortId


class Fact(BaseModel):
    id: ShortId
    text: str = Field(min_length=1, max_length=1_000)


class DraftRequest(BaseModel):
    facts: list[Fact] = Field(min_length=1, max_length=12)
    tone: Literal["warm", "direct", "brief"]
    steps: list[int] = Field(min_length=1, max_length=3, description="1 is the first email, 2 and 3 are follow-ups")


class Message(BaseModel):
    step: int
    subject: str
    body: str = Field(description="Plain text, with an empty line between paragraphs")


class Drafts(BaseModel):
    messages: list[Message] = Field(description="Exactly one for each step that was asked for")


class CheckRequest(BaseModel):
    facts: list[Fact] = Field(min_length=1, max_length=12)
    messages: list[Message] = Field(min_length=1, max_length=3)


class Claim(BaseModel):
    claim: str = Field(description="The words in the message that say this, copied exactly")
    fact_id: str | None = Field(description="The id of the fact that says the same. Null when no fact does")
    supported: bool = Field(description="True only when that fact fully says this")


class CheckedMessage(BaseModel):
    step: int
    claims: list[Claim]


class ClaimCheck(BaseModel):
    messages: list[CheckedMessage] = Field(description="Exactly one for each message")

from typing import Annotated, Literal

from pydantic import BaseModel, Field


class EmbedRequest(BaseModel):
    # The model reads about 2,000 tokens for each text, which is around 8,000 letters.
    texts: list[Annotated[str, Field(min_length=1, max_length=8_000)]] = Field(min_length=1, max_length=50)
    mode: Literal["document", "query"] = Field(description="document for people we search, query for what we look for")


class EmbedResponse(BaseModel):
    embeddings: list[list[float]]

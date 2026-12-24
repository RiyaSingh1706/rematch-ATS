"""Asks Gemini one small question, to check that the key and the model name work.

Run it from the ai folder: python -m app.try_gemini
"""

import asyncio
import sys

from pydantic import BaseModel

from app.core.agent import build_agent, run_agent
from app.core.config import settings
from app.core.errors import AIServiceError


class Skills(BaseModel):
    skills: list[str]


async def main() -> None:
    agent = build_agent(
        name="try-gemini",
        instructions=["List the technical skills named in the text."],
        output_schema=Skills,
    )
    try:
        answer = await run_agent(agent, "Built the billing page in React and the API in Node.js.", Skills)
    except AIServiceError as err:
        sys.exit(f"{err.code}: {err.message}")
    print(f"{settings.llm_model} answered: {', '.join(answer.skills)}")


asyncio.run(main())

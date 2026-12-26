from app.core.agent import build_agent, run_agent
from app.core.untrusted import UNTRUSTED_RULE, wrap_untrusted
from app.schemas.resume import ResumeProfile

INSTRUCTIONS = [
    "You turn the text of one resume into structured data.",
    UNTRUSTED_RULE,
    "Use only what the resume says. When something is missing, use null or an empty list. Never guess.",
    "List a skill only when the resume names it. Prefer a quote from the work history that shows the skill "
    "in use. If there is none, quote the line that lists it.",
    "Copy quotes and highlights word for word. Do not fix, shorten or join them.",
    "Include every job, also internships. Do not judge, rate or recommend the person.",
]


async def extract_resume(text: str) -> ResumeProfile:
    agent = build_agent(name="resume-reader", instructions=INSTRUCTIONS, output_schema=ResumeProfile)
    return await run_agent(agent, wrap_untrusted(text), ResumeProfile)

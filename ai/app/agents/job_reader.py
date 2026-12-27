from app.core.agent import build_agent, run_agent
from app.core.untrusted import UNTRUSTED_RULE, wrap_untrusted
from app.schemas.job_description import JobDescription

INSTRUCTIONS = [
    "You turn one job description into structured data that is used to find matching candidates.",
    UNTRUSTED_RULE,
    "Never guess. When the text does not give the pay, years, place, work mode or anything else, use null. "
    "Most job descriptions leave something out.",
    "Make one requirement for each separate skill or ability. Split 'React and TypeScript' into two.",
    "Use must only when the text says it is needed. Wording such as nice to have, bonus, plus or preferred is nice.",
    "Do not make requirements out of years of experience, pay, location, benefits or personal qualities "
    "such as passionate, young or friendly.",
]


async def read_job_description(text: str) -> JobDescription:
    agent = build_agent(name="job-reader", instructions=INSTRUCTIONS, output_schema=JobDescription)
    return await run_agent(agent, wrap_untrusted(text), JobDescription)

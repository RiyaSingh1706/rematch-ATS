from app.core.agent import build_agent, run_agent
from app.core.untrusted import UNTRUSTED_RULE, wrap_untrusted
from app.schemas.blocker import BlockerRequest, SuggestedBlocker

INSTRUCTIONS = [
    "You read an interviewer's notes about a past job application and find the main reason it did not end in a hire.",
    UNTRUSTED_RULE,
    "Pick the one type that fits best:",
    "runner_up: good enough, but someone else got the job. role_closed: the role was cancelled or frozen. "
    "no_response: the company did not reply in time. skill_gap: a needed skill was missing. "
    "experience_gap: too few years or too junior. compensation: pay did not match. "
    "location: place, relocation or office days. notice_period: could not start in time. "
    "candidate_withdrew: they chose to stop. performance: did poorly in an interview or task. "
    "conduct: unacceptable behaviour. unknown: the notes do not say.",
    "Use conduct only when the notes clearly describe bad behaviour. When you are not sure, use unknown.",
]


async def suggest_blocker(request: BlockerRequest) -> SuggestedBlocker:
    agent = build_agent(name="blocker-reader", instructions=INSTRUCTIONS, output_schema=SuggestedBlocker)
    facts = "\n".join(
        [
            f"Job title: {request.job_title}",
            f"Stage reached: {request.stage}",
            f"Outcome: {request.outcome}",
            f"Notes: {request.notes}",
        ]
    )
    return await run_agent(agent, wrap_untrusted(facts), SuggestedBlocker)

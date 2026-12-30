from app.core.agent import build_agent, run_agent
from app.core.untrusted import UNTRUSTED_RULE, wrap_untrusted
from app.schemas.outreach import CheckRequest, ClaimCheck

INSTRUCTIONS = [
    "You check emails from a recruiter before they are sent. Find everything in them that is not in the facts.",
    UNTRUSTED_RULE,
    "For each message, list every factual claim in the subject and the body: about the person, their work, their "
    "earlier application, the new role, the company, the pay, the place, dates, and what will happen next.",
    "A claim is supported only when one of the facts says the same. Other words are fine, but more detail, a "
    "bigger number or a stronger meaning is not. Compare with the facts only, and never with what you know "
    "or what sounds likely.",
    "A promise is a claim too, such as an interview that is reserved, a fast process or a good chance. "
    "Promises are never supported.",
    "These are not claims, so leave them out: greetings, thanks, questions, feelings, opinions such as 'I thought of "
    "you' or 'what caught my eye', invitations to talk, saying that no is a fine answer, and saying that this is a follow-up or the last email.",
    "Saying that the role suits or matches them, their background or their resume is a claim. It is supported by a "
    "fact that quotes their resume, or by a fact that names skills they share with the role. Without such a fact it "
    "is not supported.",
    "When you are not sure, set supported to false.",
]


async def check_claims(request: CheckRequest) -> ClaimCheck:
    agent = build_agent(name="claim-checker", instructions=INSTRUCTIONS, output_schema=ClaimCheck)
    facts = "\n".join(f"{fact.id}: {fact.text}" for fact in request.facts)
    parts = [f"Facts:\n{wrap_untrusted(facts)}"]
    parts += [
        f"Message for step {message.step}:\n{wrap_untrusted(f'Subject: {message.subject}\n\n{message.body}')}"
        for message in request.messages
    ]
    return await run_agent(agent, "\n\n".join(parts), ClaimCheck)

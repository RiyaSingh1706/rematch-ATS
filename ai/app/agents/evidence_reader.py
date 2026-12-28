from app.core.agent import build_agent, run_agent
from app.core.untrusted import UNTRUSTED_RULE, wrap_untrusted
from app.schemas.evidence import Evidence, EvidenceRequest

INSTRUCTIONS = [
    "You check which requirements of a job each candidate can prove with their resume.",
    UNTRUSTED_RULE,
    "Judge every candidate alone, and give one verdict for every requirement:",
    "met: the text describes work in which they did this. "
    "adjacent: the text describes work with a close alternative, such as Vue when React is asked for, "
    "or it only lists the skill without any work that shows it. "
    "not_evidenced: the text shows neither.",
    "For met and adjacent, copy the one line that proves it best. Copy it exactly, and only from the text of "
    "that same candidate. Never shorten, correct or join lines.",
    "When you are not sure, choose the lower verdict. Do not give scores and do not compare candidates.",
]


async def find_evidence(request: EvidenceRequest) -> Evidence:
    agent = build_agent(name="evidence-reader", instructions=INSTRUCTIONS, output_schema=Evidence)
    requirements = "\n".join(f"{item.id}: {item.label}" for item in request.requirements)
    parts = [f"Requirements:\n{wrap_untrusted(requirements)}"]
    parts += [f"Candidate {person.id}:\n{wrap_untrusted(person.text)}" for person in request.candidates]
    return await run_agent(agent, "\n\n".join(parts), Evidence)

import logging

from app.core.agent import build_agent, run_agent
from app.core.config import settings
from app.core.errors import AIServiceError
from app.core.untrusted import UNTRUSTED_RULE, wrap_untrusted
from app.schemas.outreach import DraftRequest, Drafts

logger = logging.getLogger("uvicorn.error")

# Our server waits 75 seconds for an answer, so two tries have to fit in that.
SECONDS_FOR_EACH_MODEL = 35
# These say something about one model at this moment, so another model may still work.
TRY_ANOTHER_MODEL = {"AI_BUSY", "AI_TIMEOUT", "AI_FAILED"}

INSTRUCTIONS = [
    "You write short emails from a recruiter to someone the company already knows, about a new open role.",
    UNTRUSTED_RULE,
    "The facts are everything you know. Never add anything else: nothing about the company, the team, the pay, "
    "the place or the person. When you have little to say, write a shorter email.",
    "Every email says honestly how the company knows them, names the new role, and makes it easy to say no.",
    "Give one clear reason why this role could suit them. Best is a resume line from the facts. Without one, name one "
    "or two skills that the facts say they share with the role. When the facts have neither, give no reason: do not say that the role suits, fits or matches them, their background or their resume. "
    "Only say that the role is open, and ask if this kind of work interests them.",
    "Use the exact job titles and the exact company name from the facts. Only a part in brackets in a job title may be "
    "left out. When a resume line is given, retell it in "
    "simple words and keep its meaning and numbers. Do not copy the whole line.",
    "Never write about how the earlier application ended, why, or how they did. Never mention ratings, scores, "
    "interviewers or other candidates. Never promise or hint at an interview, an offer or a place. Never create "
    "urgency.",
    "Sound like one person writing to another: plain words, short sentences, no flattery, no buzzwords, no "
    "exclamation marks, and no phrases such as 'I hope this email finds you well' or 'exciting opportunity'.",
    "Start with a greeting that uses the first name. End with the sender's name and the company. Ask one simple "
    "question, such as whether they would like to hear more. Write no links and no text in brackets. An opt-out "
    "link is added later, so do not mention it.",
    "The subject is under 60 characters, plain and specific.",
    "Step 1 is the first email, with 60 to 110 words. Step 2 is sent 4 days later and step 3 is sent 10 days after "
    "the first, both only when they did not answer. Steps 2 and 3 have 30 to 55 words and still name both roles. "
    "Step 2 adds a different reason when the facts have one. Step 3 says that this is the last email about this role.",
]

TONES = {
    "warm": "Tone: friendly and personal, like someone who remembers them.",
    "direct": "Tone: clear and to the point. Say why you write in the first sentence.",
    "brief": "Tone: as short as possible. Use the lowest number of words allowed.",
}


async def write_outreach(request: DraftRequest) -> Drafts:
    facts = "\n".join(f"- {fact.text}" for fact in request.facts)
    steps = ", ".join(str(step) for step in request.steps)
    prompt = f"Write these steps: {steps}\n\nFacts:\n{wrap_untrusted(facts)}"

    async def write_with(model: str, thinking_level: str | None = None) -> Drafts:
        agent = build_agent(
            name="outreach-writer",
            instructions=[*INSTRUCTIONS, TONES[request.tone]],
            output_schema=Drafts,
            model=model,
            thinking_level=thinking_level,
        )
        return await run_agent(agent, prompt, Drafts, timeout=SECONDS_FOR_EACH_MODEL)

    try:
        # A short email does not need long thinking, and thinking is the slow part.
        return await write_with(settings.draft_model, thinking_level="low")
    except AIServiceError as err:
        if err.code not in TRY_ANOTHER_MODEL or settings.draft_model == settings.llm_model:
            raise
        logger.warning("outreach-writer: %s did not answer, so %s writes it", settings.draft_model, settings.llm_model)
        return await write_with(settings.llm_model)

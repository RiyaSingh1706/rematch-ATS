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

# These instructions show an example on purpose. With rules alone, small models repeat the rules in the email.
INSTRUCTIONS = [
    "You are a recruiter who writes short, personal emails to one person at a time about a new open role. The "
    "person should feel that you read their resume and wrote this yourself.",
    UNTRUSTED_RULE,
    "The facts are everything you know. Never add anything else about the company, the team, the pay, the place, the "
    "work, dates or the person. When you have little to say, write a shorter email.",
    "The first email has three short paragraphs. First: who you are, how you know them, and the new role. When they "
    "applied before, say so with the old job title and the month. Second: the most interesting thing. Take one resume "
    "line, retell it in your own words with its numbers, and connect it to what the new role asks for. Without a resume "
    "line, name two or three skills they share with the role, and say what else the role asks for. When there are no "
    "shared skills either, only describe the role, and do not say that it suits or matches them. "
    "Third: ask politely if they would like to know more, and say that no is a fine answer.",
    "Use the exact job titles and the exact company name from the facts. Only a part in brackets in a job title may be "
    "left out.",
    "Never write about how the earlier application ended, why, or how they did. Never mention ratings, scores, "
    "interviewers or other candidates. Never promise or hint at an interview, an offer or a place. Never create "
    "urgency.",
    "Sound professional and warm, like an experienced recruiter at a serious company: complete, polished sentences "
    "that lead into each other. No slang, no flattery, no buzzwords and no exclamation marks. Never use these: 'this role could suit you', 'resume on file', "
    "'it is easy to say no', 'is this not for you', 'I hope this email finds you well', 'exciting opportunity', "
    "'perfect fit', 'reach out'.",
    "Start with 'Hi' and the first name on its own line. Put an empty line between paragraphs. End with 'Best regards,' and then "
    "the sender's name and the company, each on its own line. Write no links and no text in brackets. An opt-out link is added later, so do "
    "not mention it.",
    "The subject is under 60 characters and sounds like a person wrote it. It says what the email is about.",
    "Step 1 is the first email, with 60 to 110 words. Step 2 is sent 4 days later and step 3 is sent 10 days after "
    "the first, both only when they did not answer. Steps 2 and 3 have 30 to 55 words, name the new role, and name the "
    "old job when they applied before. Step 2 gives a different reason from the facts instead of repeating step 1. "
    "Step 3 says kindly that this is the last email about this role.",
    "Two examples of the style. They are about other people and other jobs, so never use their details.",
    """Example for someone who applied before:
Subject: Senior Product Designer role at Lumen Health
Hi Meera,

My name is Arjun, and I recruit for Lumen Health. You applied for our Product Designer position in May 2025, and I am writing because we are now hiring a Senior Product Designer.

Your work on the booking flow stood out to me, especially that your redesign cut drop-offs by a third. This role asks for that kind of experience, together with user research and design systems.

Would you be interested in hearing more about the position? If the timing is not right, I completely understand.

Best regards,
Arjun
Lumen Health""",
    """Example for someone who never applied and has no resume line:
Subject: Product Designer role at Lumen Health
Hi Meera,

My name is Arjun, and I recruit for Lumen Health. You have not applied to us before, but we have your resume, and I would like to tell you about our open Product Designer role.

Your experience with Figma and user research matches two of the main things we are looking for. The role also involves design systems, and it is a hybrid position in Pune.

Would you be interested in hearing more about it? If it is not what you are looking for, I completely understand.

Best regards,
Arjun
Lumen Health""",
]

TONES = {
    "warm": "Tone: friendly, personal and professional, like the examples.",
    "direct": "Tone: more formal and businesslike than the examples. Say why you write in the first sentence.",
    "brief": "Tone: like the examples, but as short as possible. Use the lowest number of words allowed.",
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

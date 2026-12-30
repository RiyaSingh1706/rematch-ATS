import { z } from "zod";
import { env } from "../config/env.js";
import { EMBEDDING_SIZE } from "../config/searchIndexes.js";
import { AppError } from "../middleware/errors.js";
import { BLOCKER_TYPES, REQUIREMENT_KINDS, WORK_MODES } from "../models/constants.js";

const HEALTH_TIMEOUT_MS = 2_000;
const CALL_TIMEOUT_MS = 75_000; // a little longer than the AI service waits for Gemini

// These will fail the same way every time, so trying again is pointless.
const PERMANENT_ERRORS = ["AI_NOT_SET_UP", "INVALID_INTERNAL_KEY", "VALIDATION_ERROR", "NOT_FOUND"];

export class AiError extends AppError {
  constructor(code, message) {
    super(code === "AI_BUSY" ? 429 : 503, code, message);
    this.canRetry = !PERMANENT_ERRORS.includes(code);
  }
}

const text = z.string().nullable();

const resumeAnswer = z.object({
  is_resume: z.boolean(),
  name: text,
  email: text,
  phone: text,
  location: text,
  current_title: text,
  summary: z.string(),
  skills: z.array(z.object({ name: z.string(), quote: z.string() })),
  experience: z.array(
    z.object({
      title: z.string(),
      company: z.string(),
      start: text,
      end: text,
      is_current: z.boolean(),
      highlights: z.array(z.string()),
    }),
  ),
  education: z.array(z.string()),
});

const blockerAnswer = z.object({
  type: z.enum(BLOCKER_TYPES),
  detail: z.string(),
  skill: text,
  quote: z.string(),
});

const number = z.number().nullable();

const jobAnswer = z.object({
  is_job_description: z.boolean(),
  title: text,
  department: text,
  location: text,
  work_mode: z.enum(WORK_MODES).nullable(),
  min_years: number,
  max_years: number,
  pay_min: number,
  pay_max: number,
  currency: text,
  requirements: z.array(
    z.object({
      label: z.string().trim().min(1),
      skill: text,
      kind: z.enum(REQUIREMENT_KINDS),
      weight: z.number().int().min(1).max(3),
      quote: z.string(),
    }),
  ),
});

const evidenceAnswer = z.object({
  candidates: z.array(
    z.object({
      candidate_id: z.string(),
      verdicts: z.array(
        z.object({
          requirement_id: z.string(),
          verdict: z.enum(["met", "adjacent", "not_evidenced"]),
          quote: z.string(),
        }),
      ),
    }),
  ),
});

const draftAnswer = z.object({
  messages: z.array(
    z.object({ step: z.number().int(), subject: z.string().trim().min(1), body: z.string().trim().min(1) }),
  ),
});

const claimAnswer = z.object({
  messages: z.array(
    z.object({
      step: z.number().int(),
      claims: z.array(z.object({ claim: z.string(), fact_id: text, supported: z.boolean() })),
    }),
  ),
});

const embeddingAnswer = z.object({ embeddings: z.array(z.array(z.number()).length(EMBEDDING_SIZE)) });

async function call(path, body, schema) {
  let response;
  let data;
  try {
    response = await fetch(new URL(path, env.AI_SERVICE_URL), {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-internal-key": env.INTERNAL_API_KEY },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(CALL_TIMEOUT_MS),
    });
    data = await response.json();
  } catch (err) {
    if (err.name === "TimeoutError") throw new AiError("AI_TIMEOUT", "The AI took too long to answer.");
    throw new AiError("AI_DOWN", "The AI service is not running.");
  }

  if (!response.ok) {
    throw new AiError(data.error?.code ?? "AI_FAILED", data.error?.message ?? "The AI could not answer.");
  }
  const answer = schema.safeParse(data);
  if (!answer.success) throw new AiError("AI_BAD_ANSWER", "The AI answer was not in the expected form.");
  return answer.data;
}

export const extractResume = (resumeText) => call("/extract/resume", { text: resumeText }, resumeAnswer);

export const suggestBlocker = (application) => call("/extract/blocker", application, blockerAnswer);

export const readJobDescription = (jobText) => call("/extract/job", { text: jobText }, jobAnswer);

/** Asks which requirements each person can prove. At most 5 people in one call. */
export const judgeEvidence = (question) => call("/evidence", question, evidenceAnswer);

// A message that AI left out would look like a message without problems, so that counts as a bad answer.
function requireEveryStep({ messages }, steps) {
  const byStep = new Map(messages.map((message) => [message.step, message]));
  if (steps.some((step) => !byStep.has(step))) throw new AiError("AI_BAD_ANSWER", "The AI left out one of the emails.");
  return byStep;
}

/** Writes emails from the facts and nothing else. Returns a Map from step to { subject, body }. */
export async function draftOutreach({ facts, tone, steps }) {
  return requireEveryStep(await call("/outreach/draft", { facts, tone, steps }, draftAnswer), steps);
}

/** Lists what each email claims. Returns a Map from step to { claims }. */
export async function checkOutreach({ facts, messages }) {
  const answer = await call("/outreach/check", { facts, messages }, claimAnswer);
  return requireEveryStep(answer, messages.map(({ step }) => step));
}

/** mode is "document" for the people we search, and "query" for what we are looking for. */
export async function embedTexts(texts, mode) {
  const { embeddings } = await call("/embed", { texts, mode }, embeddingAnswer);
  if (embeddings.length !== texts.length) throw new AiError("AI_BAD_ANSWER", "The AI left out some of the texts.");
  return embeddings;
}

/** Asks the AI service if it is running. Never throws, because the app must work without it. */
export async function checkAi() {
  try {
    const response = await fetch(new URL("/health", env.AI_SERVICE_URL), {
      headers: { "x-internal-key": env.INTERNAL_API_KEY },
      signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS),
    });
    if (response.status === 401) return "wrong key";
    return response.ok ? "up" : "down";
  } catch {
    return "down";
  }
}

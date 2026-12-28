import { isInSource } from "./quotes.js";
import { matchRequirements } from "./requirements.js";

const MAX_LETTERS = 9_000;
const SKILL_LIST = "Skills: ";

/**
 * The text that AI may read about a person: what they did, and nothing about who they are.
 * It leaves out the name, contact details, city, college and company. It also leaves out the summary,
 * because AI may have written it, and the interview notes, because interviewers can be unfair.
 */
export function buildBlindText({ name, email, phone, currentTitle, profile }) {
  const lines = [
    currentTitle,
    ...(profile?.experience ?? []).flatMap((job) => [job.title, ...job.highlights]),
    ...(profile?.skills ?? []).map((skill) => skill.quote),
    `${SKILL_LIST}${(profile?.skills ?? []).map((skill) => skill.name).join(", ")}`,
  ];
  const personal = [name, email, phone].filter(Boolean);
  const safe = lines.filter((line) => line?.trim() && !personal.some((detail) => isInSource(line, detail)));
  return [...new Set(safe)].join("\n").slice(0, MAX_LETTERS);
}

const nothingFound = (firstLook) => ({
  ...firstLook, verdict: "not_evidenced", quote: "", source: null, verified: false,
});

/**
 * Checks what AI said about one person. A verdict counts only when its quote really is in their text.
 * Without a real quote we go back to comparing skill names, so nobody loses marks for a mistake of the AI.
 * The list of skills proves only the skills that are in it, and never more than "adjacent".
 */
export function checkVerdicts(verdicts, { requirements, candidate, blindText }) {
  const answers = new Map(verdicts.map((verdict) => [verdict.requirementId, verdict]));
  const work = blindText.split("\n").filter((line) => !line.startsWith(SKILL_LIST)).join("\n");

  return matchRequirements(requirements, candidate).map((firstLook) => {
    const answer = answers.get(firstLook.requirementId);
    if (answer?.verdict === "not_evidenced") return nothingFound(firstLook);
    if (answer && isInSource(work, answer.quote)) {
      return { ...firstLook, verdict: answer.verdict, quote: answer.quote.trim(), source: "resume", verified: true };
    }
    if (!firstLook.verified) return nothingFound(firstLook);
    const isFromList = answer && isInSource(blindText, answer.quote);
    return isFromList ? { ...firstLook, verdict: "adjacent" } : firstLook;
  });
}

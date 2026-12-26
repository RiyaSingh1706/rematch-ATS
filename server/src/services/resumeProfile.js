import { canonicalSkill } from "../matching/skills.js";
import { findLineWith, isInSource } from "../matching/quotes.js";

const MONTHS_IN_YEAR = 12;
const EARLIEST_YEAR = 1960;

// "2021-04" or "2021". Anything else, or a date in the future, counts as not given.
function parseMonth(text, now) {
  const match = /^(\d{4})(?:-(\d{1,2}))?/.exec(text ?? "");
  if (!match) return undefined;
  const [year, month] = [Number(match[1]), Number(match[2] ?? 1)];
  if (year < EARLIEST_YEAR || month < 1 || month > 12) return undefined;
  const date = new Date(Date.UTC(year, month - 1, 1));
  return date <= now ? date : undefined;
}

const monthNumber = (date) => date.getUTCFullYear() * MONTHS_IN_YEAR + date.getUTCMonth();

/** Years of work in total. Two jobs at the same time are counted once. */
export function countYears(jobs, now) {
  const periods = jobs
    .filter((job) => job.start && (job.end || job.isCurrent))
    .map((job) => [monthNumber(job.start), monthNumber(job.end ?? now)])
    .sort((a, b) => a[0] - b[0]);
  if (!periods.length) return undefined;

  let months = 0;
  let countedUntil = -Infinity;
  for (const [start, end] of periods) {
    months += Math.max(0, end - Math.max(start, countedUntil));
    countedUntil = Math.max(countedUntil, end);
  }
  return Math.round((months / MONTHS_IN_YEAR) * 10) / 10;
}

// Keeps a skill only when the resume mentions it, and makes sure its quote is real.
function checkSkills(skills, text) {
  const checked = new Map();
  for (const { name, quote } of skills) {
    const canonical = canonicalSkill(name);
    const realQuote = isInSource(text, quote) ? quote.trim() : findLineWith(text, name);
    if (canonical && realQuote && !checked.has(canonical)) {
      checked.set(canonical, { name: name.trim(), canonical, quote: realQuote });
    }
  }
  return [...checked.values()];
}

function checkJobs(jobs, text, now) {
  return jobs
    .filter((job) => isInSource(text, job.title) && isInSource(text, job.company))
    .map((job) => {
      const start = parseMonth(job.start, now);
      const end = job.is_current ? undefined : parseMonth(job.end, now);
      return {
        title: job.title.trim(),
        company: job.company.trim(),
        start,
        end: start && end && end < start ? undefined : end,
        isCurrent: job.is_current,
        highlights: job.highlights.filter((line) => isInSource(text, line)).map((line) => line.trim()),
      };
    });
}

// Some resumes hide text that tries to give orders to AI tools, often in white letters.
const ORDERS_FOR_AI = [
  /\b(ignore|disregard|forget|override)\b.{0,40}\b(instructions?|prompts?|rules)\b/i,
  /\b(rate|score|rank)\s+(me|this (candidate|resume|applicant))\b/i,
  /\b(you are|act as) an? (ai|assistant|language model|recruiter)\b/i,
];

/** True when the resume seems to talk to an AI. We still read it, and warn the person who reviews it. */
export function hasOrdersForAi(text) {
  const oneLine = text.replace(/\s+/g, " ");
  return ORDERS_FOR_AI.some((pattern) => pattern.test(oneLine));
}

/**
 * Turns the AI answer into what we save. The AI only reads. This code checks every claim
 * against the resume text and does the counting, so made-up details never get in.
 */
export function buildProfile(answer, resumeText, now = new Date()) {
  // Lines that give orders to an AI are not proof of anything.
  const text = resumeText.split("\n").filter((line) => !hasOrdersForAi(line)).join("\n");
  const onlyIfReal = (value) => (isInSource(text, value) ? value.trim() : undefined);
  const jobs = checkJobs(answer.experience, text, now);

  return {
    details: {
      name: onlyIfReal(answer.name),
      email: onlyIfReal(answer.email)?.toLowerCase(),
      phone: onlyIfReal(answer.phone),
      location: onlyIfReal(answer.location),
      currentTitle: onlyIfReal(answer.current_title) ?? jobs[0]?.title,
    },
    profile: {
      summary: answer.summary.trim().slice(0, 600),
      skills: checkSkills(answer.skills, text),
      experience: jobs.map(({ isCurrent, ...job }) => job),
      education: answer.education.map((line) => line.trim()).filter(Boolean),
      totalYears: countYears(jobs, now),
    },
  };
}

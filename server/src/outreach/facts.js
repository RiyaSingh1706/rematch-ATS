import { isInSource } from "../matching/quotes.js";
import { hasOrdersForAi } from "../services/resumeProfile.js";

const MOST_STRENGTHS = 3;

const monthYear = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

/**
 * The best lines from the resume for this role: must-haves first, then the most important ones.
 * A line counts only when it proves the skill and is still in the person's work history today.
 */
export function pickStrengths({ evidence, requirements, candidate }) {
  const work = (candidate.profile?.experience ?? []).flatMap((job) => job.highlights ?? []).join("\n");
  const byId = new Map(requirements.map((requirement) => [requirement.id, requirement]));
  const seen = new Set();

  return evidence
    .filter(({ verdict, verified, source }) => verdict === "met" && verified && source === "resume")
    .map(({ requirementId, quote }) => ({ requirement: byId.get(requirementId), quote }))
    .filter(({ requirement, quote }) => requirement && isInSource(work, quote) && !hasOrdersForAi(quote))
    .sort(
      (a, b) =>
        (b.requirement.kind === "must") - (a.requirement.kind === "must") || b.requirement.weight - a.requirement.weight,
    )
    .filter(({ quote }) => !seen.has(quote) && seen.add(quote)) // one line can prove two skills
    .slice(0, MOST_STRENGTHS)
    .map(({ requirement, quote }) => ({ need: requirement.label, quote }));
}

// "Backend Engineer (Java and Spring Boot)" sounds strange in an email, so the part in brackets is optional.
const shortTitle = (title) => title.replace(/\s*\([^)]*\)/g, "").trim() || title;

/**
 * Everything an email may say. AI gets this list and nothing else. It is written out field by field, so
 * an old reason, a rating, a score or a note from an interviewer has no way in.
 */
export function buildFacts({ candidate, application, role, match, requirements, recruiterName, companyName }) {
  const firstName = candidate.name.trim().split(/\s+/)[0];
  const strengths = pickStrengths({ evidence: match.evidence, requirements, candidate });

  const facts = [
    { text: `The person's first name is ${firstName}.`, mention: firstName },
    application
      ? {
          text: `They applied to ${companyName} for the job "${application.jobTitle}" in ${monthYear.format(application.appliedAt)}.`,
          mention: shortTitle(application.jobTitle),
        }
      : { text: `${companyName} has their resume. They have not applied for a job there.` },
    { text: `${companyName} has a new open role: "${role.title}".`, mention: shortTitle(role.title) },
    ...strengths.map(({ need, quote }) => ({
      text: `Their resume says: "${quote}". This fits the new role, which asks for: ${need}.`,
    })),
    { text: `The sender is ${recruiterName}, who recruits for ${companyName}.`, mention: companyName },
  ];
  return facts.map((fact, i) => ({ id: `f${i + 1}`, ...fact }));
}

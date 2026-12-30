import { isInSource } from "../matching/quotes.js";
import { hasOrdersForAi } from "../services/resumeProfile.js";

const MOST_STRENGTHS = 3;
const MOST_SKILLS = 5;
// Anything longer is a whole paragraph, which is no use in a short email.
const LONGEST_LINE = 400;
const LONGEST_NEED = 120;

const monthYear = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

// "Languages: Java, Python, C++" names skills, but it does not show any work.
const isList = (line, skills) =>
  /^[^.,:]{1,40}:/.test(line.trim()) || skills.filter(({ name }) => isInSource(line, name)).length > 3;

// Lines about real work: from their jobs, and lines from other places, such as projects, that AI has read.
function findWork({ profile }, readByAi) {
  const skills = profile?.skills ?? [];
  const jobs = (profile?.experience ?? []).flatMap((job) => job.highlights ?? []);
  const others = readByAi ? skills.map(({ quote }) => quote).filter((line) => line && !isList(line, skills)) : [];
  return [...jobs, ...others].join("\n");
}

/**
 * The best lines from the resume for this role: must-haves first, then the most important ones.
 * A line counts only when it proves the skill and is still in the person's profile today.
 */
export function pickStrengths({ evidence, readByAi, requirements, candidate }) {
  const work = findWork(candidate, readByAi);
  const byId = new Map(requirements.map((requirement) => [requirement.id, requirement]));
  const seen = new Set();

  return evidence
    .filter(({ verdict, verified, source }) => verdict === "met" && verified && source === "resume")
    .map(({ requirementId, quote }) => ({ requirement: byId.get(requirementId), quote }))
    .filter(({ requirement, quote }) => requirement && quote.length <= LONGEST_LINE && isInSource(work, quote) && !hasOrdersForAi(quote))
    .sort(
      (a, b) =>
        (b.requirement.kind === "must") - (a.requirement.kind === "must") || b.requirement.weight - a.requirement.weight,
    )
    .filter(({ quote }) => !seen.has(quote) && seen.add(quote)) // one line can prove two skills
    .slice(0, MOST_STRENGTHS)
    .map(({ requirement, quote }) => ({ need: requirement.label, quote }));
}

/** Skills that are in the resume and that the role asks for by name, must-haves first. */
export function findSharedSkills({ role, candidate }) {
  const byCanonical = new Map((candidate.profile?.skills ?? []).map((skill) => [skill.canonical, skill.name]));
  const wanted = (role.requirements ?? []).toSorted((a, b) => (b.kind === "must") - (a.kind === "must"));
  const names = wanted.map(({ canonical }) => canonical && byCanonical.get(canonical)).filter(Boolean);
  return [...new Set(names)].slice(0, MOST_SKILLS);
}

const MODES = { onsite: "on site", hybrid: "hybrid", remote: "remote" };

// What the recruiter can say about the job itself. It comes from the job description that they checked.
function describeRole({ location, workMode, requirements = [] }) {
  const place = [location, MODES[workMode]].filter(Boolean).join(", ");
  const asks = requirements.filter(({ kind, label }) => kind === "must" && label.length <= LONGEST_NEED).slice(0, MOST_SKILLS).map(({ label }) => label);
  return [place && `The new role is: ${place}.`, asks.length && `The new role asks for: ${asks.join("; ")}.`].filter(Boolean);
}

// "Backend Engineer (Java and Spring Boot)" sounds strange in an email, so the part in brackets is optional.
const shortTitle = (title) => title.replace(/\s*\([^)]*\)/g, "").trim() || title;

/**
 * Everything an email may say. AI gets this list and nothing else. It is written out field by field, so
 * an old reason, a rating, a score or a note from an interviewer has no way in.
 */
export function buildFacts({ candidate, application, role, match, requirements, recruiterName, companyName }) {
  const firstName = candidate.name.trim().split(/\s+/)[0];
  const strengths = pickStrengths({ evidence: match.evidence, readByAi: match.readByAi, requirements, candidate });
  const skills = findSharedSkills({ role, candidate });

  const facts = [
    { text: `The person's first name is ${firstName}.`, mention: firstName },
    application
      ? {
          text: `They applied to ${companyName} for the job "${application.jobTitle}" in ${monthYear.format(application.appliedAt)}.`,
          mention: shortTitle(application.jobTitle),
        }
      : { text: `${companyName} has their resume. They have not applied for a job there.` },
    { text: `${companyName} has a new open role: "${role.title}".`, mention: shortTitle(role.title) },
    ...describeRole(role).map((text) => ({ text })),
    ...strengths.map(({ need, quote }) => ({
      text: `Their resume says: "${quote}". This fits the new role, which asks for: ${need}.`,
    })),
    ...(skills.length
      ? [{ text: `Their resume has these skills, and the new role asks for them: ${skills.join(", ")}.` }]
      : []),
    { text: `The sender is ${recruiterName}, who recruits for ${companyName}.`, mention: companyName },
  ];
  return facts.map((fact, i) => ({ id: `f${i + 1}`, ...fact }));
}

import { findLineWith, isInSource } from "./quotes.js";
import { skillFamily } from "./skills.js";

const LIST_FROM = 4; // a line that names this many of their skills only lists them
const SHORT = 3; // words

// "Tools: Git, Docker and Jira" only names things. "Built a shop in React" says what somebody did.
function isList(line, skills) {
  const parts = line.replace(/^[^:]{1,30}:/, "").split(/[,;|•·/]|\band\b|&/i).map((part) => part.trim()).filter(Boolean);
  const named = skills.filter(({ name, canonical }) => [name, canonical].some((word) => word && findLineWith(line, word)));
  return parts.every((part) => part.split(/\s+/).length <= SHORT) || named.length >= LIST_FROM;
}

/**
 * The lines that show what somebody did: job titles, work lines, and other resume lines such as a project.
 * Lists of skills and the summary at the top are only claims.
 */
function findWorkLines({ currentTitle, profile }) {
  const skills = profile?.skills ?? [];
  const jobs = (profile?.experience ?? []).flatMap(({ title, highlights }) => [title, ...(highlights ?? [])]);
  const others = skills
    .map(({ quote }) => quote)
    .filter((quote) => quote && !isInSource(profile.summary ?? "", quote) && !isList(quote, skills));
  return [currentTitle, ...jobs, ...others].filter(Boolean);
}

/**
 * Separates what somebody shows from what they only list. AI and our own first look both pass through here,
 * so a claim is never worth as much as proof:
 *   met            the skill is shown in real work
 *   adjacent       a related skill is shown in real work, or the work shows only a part of it
 *   listed         the skill is named, and nothing shows it
 *   not_evidenced  neither, also when only a related skill is listed
 */
export function gradeProof(evidence, { requirements, candidate }) {
  const lines = findWorkLines(candidate);
  const skills = candidate.profile?.skills ?? [];
  const asked = new Map(requirements.map(({ id, canonical }) => [id, canonical]));
  const findProof = (skill) => lines.find((line) => [skill.name, skill.canonical].some((word) => word && findLineWith(line, word)));
  const isWork = (quote) => lines.some((line) => isInSource(line, quote));

  return evidence.map((item) => {
    const canonical = asked.get(item.requirementId);
    const family = canonical && skillFamily(canonical);
    const same = canonical && skills.find((skill) => skill.canonical === canonical);
    const withProof = (verdict, quote) => ({ ...item, verdict, quote, source: "resume", verified: isInSource(candidate.resume?.rawText ?? "", quote) });

    if (item.verdict !== "not_evidenced") {
      if (isWork(item.quote)) return item;
      const line = item.verdict === "met" && same && findProof(same);
      if (line) return withProof("met", line);
      const related = family && skills.filter((skill) => skill.canonical !== canonical && skillFamily(skill.canonical) === family);
      const relatedLine = related && related.map(findProof).find(Boolean);
      if (relatedLine) return withProof("adjacent", relatedLine);
    }
    if (same) return withProof("listed", same.quote ?? "");
    // AI matched a requirement that is not one of our known skills with a line that only lists it.
    if (item.verdict !== "not_evidenced" && !canonical) return { ...item, verdict: "listed" };
    return { ...item, verdict: "not_evidenced", quote: "", source: null, verified: false };
  });
}

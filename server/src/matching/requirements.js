import { isInSource } from "./quotes.js";
import { skillFamily } from "./skills.js";

const POINTS = { met: 1, adjacent: 0.6, not_evidenced: 0 };

/**
 * First look at each requirement, by comparing skill names only.
 * The AI reads the best people more closely later.
 */
export function matchRequirements(requirements, candidate) {
  const skills = candidate.profile?.skills ?? [];
  const resumeText = candidate.resume?.rawText ?? "";

  return requirements.map(({ id, canonical }) => {
    const family = canonical && skillFamily(canonical);
    const same = canonical && skills.find((skill) => skill.canonical === canonical);
    const close = family && skills.find((skill) => skillFamily(skill.canonical) === family);
    const found = same || close;
    if (!found) return { requirementId: id, verdict: "not_evidenced", quote: "", source: null, verified: false };
    return {
      requirementId: id,
      verdict: same ? "met" : "adjacent",
      quote: found.quote ?? "",
      source: "resume",
      verified: isInSource(resumeText, found.quote),
    };
  });
}

/** How well one kind of requirement ("must" or "nice") is covered, from 0 to 1. Heavier ones count more. */
export function requirementScore(kind, requirements, evidence) {
  const verdicts = new Map(evidence.map((item) => [item.requirementId, item.verdict]));
  let points = 0;
  let total = 0;
  for (const { id, weight } of requirements.filter((requirement) => requirement.kind === kind)) {
    points += weight * (POINTS[verdicts.get(id)] ?? 0);
    total += weight;
  }
  return total ? points / total : 1; // nothing asked, so nothing is missing
}

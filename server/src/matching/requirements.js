import { findLineWith, isInSource } from "./quotes.js";
import { skillFamily } from "./skills.js";

const POINTS = { met: 1, adjacent: 0.6, not_evidenced: 0 };

/** Compares skill names only, so a skill that is just listed counts as much as real work. */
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

/**
 * First look at each requirement, before AI reads the best people more closely. It follows the same rule as AI:
 * a skill that is only listed, without any work that shows it, counts as "adjacent". Otherwise a resume
 * stuffed with keywords would take the first places.
 */
export function takeFirstLook(requirements, candidate) {
  const work = (candidate.profile?.experience ?? []).flatMap(({ title, highlights }) => [title, ...(highlights ?? [])]).join("\n");
  const canonicals = new Map(requirements.map(({ id, canonical }) => [id, canonical]));
  const names = new Map((candidate.profile?.skills ?? []).map(({ canonical, name }) => [canonical, name]));
  return matchRequirements(requirements, candidate).map((item) => {
    if (item.verdict !== "met") return item;
    const canonical = canonicals.get(item.requirementId);
    const isShown = [canonical, names.get(canonical)].some((name) => name && findLineWith(work, name));
    return isShown ? item : { ...item, verdict: "adjacent" };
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

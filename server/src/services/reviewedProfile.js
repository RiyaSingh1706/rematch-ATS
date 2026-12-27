import { findLineWith, isInSource } from "../matching/quotes.js";
import { canonicalSkill } from "../matching/skills.js";

// Keeps each skill once. The quote has to be a real line from the resume, so a skill that a person
// adds gets the line that mentions it, or no quote at all.
function cleanSkills(skills, resumeText) {
  const cleaned = new Map();
  for (const { name, quote } of skills) {
    const canonical = canonicalSkill(name);
    if (cleaned.has(canonical)) continue;
    const realQuote = isInSource(resumeText, quote) ? quote : findLineWith(resumeText, name);
    cleaned.set(canonical, { name, canonical, quote: realQuote ?? "" });
  }
  return [...cleaned.values()];
}

/** Prepares a profile that a person has corrected, so it can be saved. */
export function cleanReviewedProfile(profile, resumeText = "") {
  return { ...profile, skills: cleanSkills(profile.skills, resumeText) };
}

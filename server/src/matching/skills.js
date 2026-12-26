import { readFileSync } from "node:fs";

// Each family holds skills that are close to each other, and each skill has its other spellings.
const families = JSON.parse(readFileSync(new URL("./skills.json", import.meta.url), "utf8"));

const canonicalByName = new Map();
const familyByCanonical = new Map();

for (const [family, skills] of Object.entries(families)) {
  for (const [canonical, aliases] of Object.entries(skills)) {
    familyByCanonical.set(canonical, family);
    for (const name of [canonical, ...aliases]) canonicalByName.set(name, canonical);
  }
}

/** Gives every spelling of a skill the same name, so "ReactJS" and "React 18" both become "react". */
export function canonicalSkill(name) {
  const clean = name.trim().toLowerCase().replace(/\s+/g, " ");
  const withoutVersion = clean.replace(/\s+v?\d+(\.[\dx]+)*$/, "");
  return canonicalByName.get(clean) ?? canonicalByName.get(withoutVersion) ?? clean;
}

/** The family of a skill, or null when we do not know the skill. */
export function skillFamily(canonical) {
  return familyByCanonical.get(canonical) ?? null;
}

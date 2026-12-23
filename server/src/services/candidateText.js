import { createHash } from "node:crypto";

export function hashText(text) {
  return createHash("sha256").update(text).digest("hex");
}

// Text used for search and embeddings. It leaves out the name, contact details,
// location and college, so they cannot affect who gets matched.
export function buildSearchText({ currentTitle, profile }) {
  const jobs = profile.experience.map((job) => [job.title, ...job.highlights].join(". "));
  const skills = profile.skills.map((skill) => skill.name).join(", ");
  return [currentTitle, profile.summary, `Skills: ${skills}`, ...jobs].filter(Boolean).join("\n");
}

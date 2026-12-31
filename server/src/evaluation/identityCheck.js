import { buildBlindText } from "../matching/evidence.js";
import { scoreCandidate } from "../matching/scoreCandidate.js";
import { buildSearchText } from "../services/candidateText.js";
import { EVALUATION_DATE } from "./people.js";

const OTHER = { name: "Test Person", email: "test.person@example.com", phone: "+1 200 555 0100", college: "Another College" };

/** The same person with another name, email, phone number and college, also inside the resume text. */
export function changeIdentity(candidate) {
  const { name, email, phone, profile, resume } = candidate;
  const education = profile.education.map((line) => line.replace(/, [^,]+,/, `, ${OTHER.college},`));
  let rawText = resume.rawText.replaceAll(name, OTHER.name).replaceAll(email, OTHER.email).replaceAll(phone, OTHER.phone);
  profile.education.forEach((line, i) => {
    rawText = rawText.replaceAll(line, education[i]);
  });
  return {
    ...candidate, name: OTHER.name, email: OTHER.email, phone: OTHER.phone,
    profile: { ...profile, education },
    resume: { ...resume, rawText },
  };
}

/**
 * Does another name or college change anything? Checks the text that search uses, the text that AI reads,
 * and the score. Returns true when all three stay the same.
 */
export function isIdentityIgnored({ candidate, applications }, { role, evidence, sem }) {
  const other = changeIdentity(candidate);
  if (buildSearchText(other) !== buildSearchText(candidate) || buildBlindText(other) !== buildBlindText(candidate)) return false;
  const score = (person) => scoreCandidate({ candidate: person, applications, role, evidence, sem, now: EVALUATION_DATE });
  const [before, after] = [score(candidate), score(other)];
  return before.fit === after.fit && before.confidence === after.confidence;
}

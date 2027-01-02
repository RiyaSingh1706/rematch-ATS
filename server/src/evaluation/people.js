import { estimateYearsNow } from "../matching/experience.js";
import { buildCandidates, REFERENCE_DATE } from "../seed/buildCandidates.js";
import { hashText } from "../services/candidateText.js";
import { buildNewPeople } from "./newPeople.js";

// "Today" for the evaluation. With the real date, years and scores would slowly change.
export const EVALUATION_DATE = REFERENCE_DATE;

let people;

/** The 100 people of this round. Each of them belongs to one role. */
export function getEvaluationPeople() {
  people ??= buildNewPeople();
  return people;
}

/** The 20 people who are graded and ranked for one role. */
export const getPeopleFor = (roleKey) => getEvaluationPeople().filter((person) => person.roleKey === roleKey);

/** Every text a keyword search would look through: the normal pool and the new people. It decides which words are rare. */
export const getSearchTexts = () =>
  [...buildCandidates(), ...getEvaluationPeople()].map(({ candidate }) => ({ id: candidate._id, text: candidate.searchText }));

/**
 * What the person who grades may see: only the work, and nothing about who somebody is. It also has no score.
 * The order is mixed but always the same, so nobody can guess groups from it.
 */
export function listPeopleToGrade(roleKey) {
  const place = ({ candidate }) => hashText(roleKey + candidate._id);
  return getPeopleFor(roleKey)
    .toSorted((a, b) => (place(a) < place(b) ? -1 : 1))
    .map(({ candidate: { _id, currentTitle, profile, resume } }, i) => ({
      candidateId: _id,
      number: i + 1,
      currentTitle,
      yearsNow: estimateYearsNow(profile.totalYears, resume.uploadedAt, EVALUATION_DATE),
      summary: profile.summary,
      skills: profile.skills.map(({ name }) => name),
      experience: profile.experience.map(({ title, start, end, highlights }) => ({ title, start, end, highlights })),
    }));
}

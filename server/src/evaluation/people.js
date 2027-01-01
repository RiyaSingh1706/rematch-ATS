import { estimateYearsNow } from "../matching/experience.js";
import { latestApplication } from "../matching/pastSignal.js";
import { buildCandidates, REFERENCE_DATE } from "../seed/buildCandidates.js";
import { hashText } from "../services/candidateText.js";
import { FIRST_ROUND } from "./rounds.js";

// "Today" for the evaluation. With the real date, years and scores would slowly change.
export const EVALUATION_DATE = REFERENCE_DATE;

let pool;

/**
 * Everyone made by the seed script, exactly as they were made. We do not read them from the database:
 * a corrected profile or a test email there would change the result of the evaluation.
 */
export function getSeedPool() {
  pool ??= buildCandidates().map(({ candidate, applications }) => ({ candidate, applications }));
  return pool;
}

/** The 30 people we kept aside. Nothing was ever tuned on them. */
export const getEvaluationPeople = () => getSeedPool().filter(({ candidate }) => candidate.evaluationReserved);

/**
 * What the person who grades may see: work and history, and nothing about who somebody is.
 * It also has no score. The order is mixed but always the same, so nobody can guess groups from it.
 */
export function listPeopleToGrade(roleKey, round) {
  const mix = round === FIRST_ROUND ? roleKey : `${round}${roleKey}`; // another order in each round
  return getEvaluationPeople()
    .map(({ candidate, applications }) => ({ candidate, last: latestApplication(applications) }))
    .toSorted((a, b) => (hashText(mix + a.candidate._id) < hashText(mix + b.candidate._id) ? -1 : 1))
    .map(({ candidate: { _id, currentTitle, location, profile, resume }, last }, i) => ({
      candidateId: _id,
      number: i + 1,
      currentTitle,
      location,
      yearsNow: estimateYearsNow(profile.totalYears, resume.uploadedAt, EVALUATION_DATE),
      summary: profile.summary,
      skills: profile.skills.map(({ name }) => name),
      experience: profile.experience.map(({ title, start, end, highlights }) => ({ title, start, end, highlights })),
      lastTime: {
        jobTitle: last.jobTitle,
        appliedAt: last.appliedAt,
        stageReached: last.stageReached,
        outcome: last.outcome,
        rating: last.rating,
        notes: last.notes,
        blocker: last.blocker && { type: last.blocker.type, detail: last.blocker.detail, confirmed: last.blocker.confirmed },
      },
    }));
}

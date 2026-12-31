import { calculateFit } from "../matching/finalFit.js";
import { latestApplication } from "../matching/pastSignal.js";
import { scoreCandidate } from "../matching/scoreCandidate.js";
import { semanticScore } from "../matching/semantic.js";
import { EVALUATION_DATE } from "./people.js";

/**
 * Every way of ranking that we compare. "no_history" and "no_opinion" answer how much old interviews matter:
 * the first leaves out the interview score, and the second also doubts "did not pass the interview".
 */
export const METHODS = ["keyword", "meaning", "skills_only", "no_ai", "no_opinion", "no_history", "full"];

const withoutPast = (scores) => ({ ...scores, past: null });

// Best first. With equal scores the id decides, so the order never changes by itself.
const toOrder = (points) =>
  [...points].sort(([a, x], [b, y]) => y - x || (a < b ? -1 : 1)).map(([id]) => id);

/**
 * Ranks the same people for one role with every method.
 * similarity, keywords: Map from id to a number. evidence: Map from id to the checked answers of AI.
 */
export function rankWithEveryMethod({ role, people, similarity, keywords, evidence }) {
  const score = ({ candidate, applications }, proof) =>
    scoreCandidate({
      candidate, applications, role, evidence: proof,
      sem: semanticScore(similarity.get(candidate._id)),
      now: EVALUATION_DATE,
    });
  const results = new Map(people.map((person) => [person.candidate._id, score(person, evidence.get(person.candidate._id))]));
  // "Did not pass the interview" is what an interviewer thought, so "no_opinion" is only unsure about it.
  const failedInterview = new Set(
    people
      .filter(({ applications }) => latestApplication(applications)?.blocker?.type === "performance")
      .map(({ candidate }) => candidate._id),
  );
  const orderBy = (getPoints) => toOrder([...results].map(([id, result]) => [id, getPoints(id, result)]));

  const orders = {
    keyword: orderBy((id) => keywords.get(id)),
    meaning: orderBy((id) => similarity.get(id)),
    skills_only: orderBy((id, { scores }) => calculateFit(withoutPast(scores), "resolved", role.weights)),
    no_ai: toOrder(people.map((person) => [person.candidate._id, score(person).fit])),
    no_opinion: orderBy((id, { scores, blockerCheck: { status } }) =>
      calculateFit(withoutPast(scores), failedInterview.has(id) && status === "still_applies" ? "uncertain" : status, role.weights),
    ),
    no_history: orderBy((id, { scores, blockerCheck }) => calculateFit(withoutPast(scores), blockerCheck.status, role.weights)),
    full: orderBy((id, { fit }) => fit),
  };
  return { orders, results };
}

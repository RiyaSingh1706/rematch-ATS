import { calculateFit } from "../matching/finalFit.js";
import { matchRequirements, requirementScore } from "../matching/requirements.js";
import { scoreCandidate } from "../matching/scoreCandidate.js";
import { semanticScore } from "../matching/semantic.js";
import { EVALUATION_DATE } from "./people.js";

/**
 * Every way of ranking that we compare. "rematch" is exactly the score of the match page. The two after it show what
 * its parts are worth: "no_ai" only compares skill names, and in "no_proof" a skill that is only listed counts in full.
 */
export const METHODS = ["keyword", "meaning", "rematch", "no_ai", "no_proof"];

// Best first. With equal scores the id decides, so the order never changes by itself.
const toOrder = (points) =>
  [...points].sort(([a, x], [b, y]) => y - x || (a < b ? -1 : 1)).map(([id]) => id);

/**
 * Ranks the same people for one role with every method.
 * similarity, keywords: Map from id to a number. evidence: Map from id to the checked answers of AI.
 */
export function rankWithEveryMethod({ role, people, similarity, keywords, evidence }) {
  const score = ({ candidate, applications }, answers) =>
    scoreCandidate({ candidate, applications, role, evidence: answers, sem: semanticScore(similarity.get(candidate._id)), now: EVALUATION_DATE });

  const results = new Map(people.map((person) => [person.candidate._id, score(person, evidence.get(person.candidate._id))]));

  // The same score, before proof.js separates claims from work.
  const fitWithoutProof = ({ candidate }) => {
    const claims = matchRequirements(role.requirements, candidate);
    const count = (kind) => requirementScore(kind, role.requirements, claims);
    return calculateFit({ ...results.get(candidate._id).scores, must: count("must"), nice: count("nice") });
  };
  const orderBy = (getPoints) => toOrder(people.map((person) => [person.candidate._id, getPoints(person)]));

  const orders = {
    keyword: orderBy(({ candidate }) => keywords.get(candidate._id)),
    meaning: orderBy(({ candidate }) => similarity.get(candidate._id)),
    rematch: orderBy(({ candidate }) => results.get(candidate._id).fit),
    no_ai: orderBy((person) => score(person).fit),
    no_proof: orderBy(fitWithoutProof),
  };
  return { orders, results };
}

import { hashText } from "../services/candidateText.js";
import { compareGroups } from "./groups.js";
import {
  average, countRelevant, falsePositivesAt, isRelevant, ndcgAt, precisionAt, recallAt,
} from "./metrics.js";
import { METHODS } from "./methods.js";
import { listPeopleToGrade } from "./people.js";

const TOP = 10;
const FIRST = 5;

const measure = (order, grades) => ({
  precision5: precisionAt(FIRST, order, grades),
  recall10: recallAt(TOP, order, grades),
  ndcg10: ndcgAt(TOP, order, grades),
  falsePositives: falsePositivesAt(TOP, order, grades),
});

/** Where our own ranking disagrees most with the grades: good people too low, and wrong people too high. */
function findMistakes({ role, orders, results, grades }) {
  return orders.rematch.flatMap((id, i) => {
    const rank = i + 1;
    const grade = grades.get(id);
    const isMissed = isRelevant(grades, id) && rank > TOP;
    const isWrong = !isRelevant(grades, id) && rank <= FIRST;
    if (!isMissed && !isWrong) return [];
    const { fit, scores, evidence } = results.get(id);
    const verdicts = new Map(evidence.map(({ requirementId, verdict }) => [requirementId, verdict]));
    const mustsWith = (verdict) => role.requirements.filter((r) => r.kind === "must" && verdicts.get(r.id) === verdict).map((r) => r.label);
    return [{
      roleKey: role.key, candidateId: id, kind: isMissed ? "missed" : "wrong", rank, grade, fit, scores,
      missing: mustsWith("not_evidenced"),
      onlyListed: mustsWith("listed"),
      // A great person on place 30 is a worse mistake than a good one on place 11.
      size: isMissed ? grade * (rank - TOP) : (2 - grade) * (FIRST + 1 - rank),
    }];
  });
}

/**
 * Turns the rankings into the numbers on the evaluation page. No AI, no database and no clock,
 * so the same rankings and grades always give the same report.
 * ranked: [{ role, people, orders, results, grades, identityChanges }], one for each role.
 */
export function buildReport(ranked) {
  const everyone = ranked.flatMap(({ people }) => people);
  const methods = METHODS.map((key) => {
    const roles = ranked.map(({ role, orders, grades }) => ({ roleKey: role.key, ...measure(orders[key], grades) }));
    return {
      key,
      precision5: average(roles.map(({ precision5 }) => precision5)),
      recall10: average(roles.map(({ recall10 }) => recall10)),
      ndcg10: average(roles.map(({ ndcg10 }) => ndcg10)),
      falsePositives: roles.reduce((sum, { falsePositives }) => sum + falsePositives.length, 0),
      roles,
    };
  });

  return {
    methods,
    roles: ranked.map(({ role, people, grades }) => ({
      key: role.key,
      title: role.title,
      people: people.length,
      relevant: countRelevant(grades),
      chance: countRelevant(grades) / people.length, // Precision@5 of somebody who picks at random
    })),
    mistakes: ranked.flatMap(findMistakes).toSorted((a, b) => b.size - a.size || a.rank - b.rank),
    groups: compareGroups(everyone, ranked.map(({ orders }) => orders.rematch.slice(0, TOP))),
    identity: {
      checked: everyone.length,
      changed: ranked.reduce((sum, { identityChanges }) => sum + identityChanges, 0),
    },
    // The numbers are the ones the grader saw, so everyone can be looked up on the grading page.
    people: ranked.flatMap(({ role, people }) => {
      const numbers = new Map(listPeopleToGrade(role.key).map(({ candidateId, number }) => [candidateId, number]));
      return people.map(({ candidate: { _id, name } }) => ({ _id, name, roleKey: role.key, number: numbers.get(_id) }));
    }),
    // Two runs with the same fingerprint gave exactly the same rankings from the same grades.
    fingerprint: hashText(JSON.stringify(ranked.map(({ orders, grades }) => [orders, [...grades].toSorted()]))),
  };
}

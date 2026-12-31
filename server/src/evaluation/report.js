import { hashText } from "../services/candidateText.js";
import { compareGroups } from "./groups.js";
import {
  average, countRelevant, falsePositivesAt, isRelevant, ndcgAt, precisionAt, recallAt,
} from "./metrics.js";
import { METHODS } from "./methods.js";

const TOP = 10;
const FIRST = 5;

const measure = (order, grades) => ({
  precision5: precisionAt(FIRST, order, grades),
  recall10: recallAt(TOP, order, grades),
  ndcg10: ndcgAt(TOP, order, grades),
  falsePositives: falsePositivesAt(TOP, order, grades),
});

// Who comes into the top 10 and who falls out of it when we rank in another way.
function compareTop(full, other) {
  const [before, after] = [full.slice(0, TOP), other.slice(0, TOP)];
  return { enters: after.filter((id) => !before.includes(id)), leaves: before.filter((id) => !after.includes(id)) };
}

/** Where our own ranking disagrees most with the grades: good people too low, and wrong people too high. */
function findMistakes({ role, orders, results, grades }) {
  return orders.full.flatMap((id, i) => {
    const rank = i + 1;
    const grade = grades.get(id);
    const isMissed = isRelevant(grades, id) && rank > TOP;
    const isWrong = !isRelevant(grades, id) && rank <= FIRST;
    if (!isMissed && !isWrong) return [];
    const { fit, scores, blockerCheck, evidence } = results.get(id);
    const verdicts = new Map(evidence.map(({ requirementId, verdict }) => [requirementId, verdict]));
    return [{
      roleKey: role.key, candidateId: id, kind: isMissed ? "missed" : "wrong", rank, grade, fit, scores, blockerCheck,
      missing: role.requirements.filter((r) => r.kind === "must" && verdicts.get(r.id) === "not_evidenced").map((r) => r.label),
      // A great person on place 30 is a worse mistake than a good one on place 11.
      size: isMissed ? grade * (rank - TOP) : (2 - grade) * (FIRST + 1 - rank),
    }];
  });
}

/**
 * Turns the rankings into the numbers on the evaluation page. No AI, no database and no clock,
 * so the same rankings and grades always give the same report.
 * ranked: [{ role, orders, results, grades, lost, identityChanges }], one for each role.
 */
export function buildReport(ranked, people) {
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
    roles: ranked.map(({ role, orders, grades, lost }) => ({
      key: role.key,
      title: role.title,
      relevant: countRelevant(grades),
      chance: countRelevant(grades) / people.length, // Precision@5 of somebody who picks at random
      lost,
      noHistory: compareTop(orders.full, orders.no_history),
      noOpinion: compareTop(orders.full, orders.no_opinion),
    })),
    mistakes: ranked.flatMap(findMistakes).toSorted((a, b) => b.size - a.size || a.rank - b.rank),
    groups: compareGroups(people, ranked.map(({ orders }) => orders.full.slice(0, TOP))),
    identity: {
      checked: ranked.length * people.length,
      changed: ranked.reduce((sum, { identityChanges }) => sum + identityChanges, 0),
    },
    people: people.map(({ candidate: { _id, name, currentTitle } }) => ({ _id, name, currentTitle })),
    // Two runs with the same fingerprint gave exactly the same rankings from the same grades.
    fingerprint: hashText(JSON.stringify(ranked.map(({ orders, grades }) => [orders, [...grades].toSorted()]))),
  };
}

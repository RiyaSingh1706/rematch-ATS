import { explainFit } from "./points.js";

/**
 * Puts everyone in order for these weights, right here in the browser. The same order as
 * server/src/matching/rankPeople.js: people AI has read first, then the best fit. History does not change it.
 */
export function rankMatches(matches, weights) {
  return matches
    .map((match) => ({ ...match, fit: explainFit(match, weights).fit }))
    .sort(
      (a, b) => b.readByAi - a.readByAi || b.fit - a.fit || (a.candidate._id < b.candidate._id ? -1 : 1),
    )
    .map((match, index) => ({ ...match, rank: index + 1 }));
}

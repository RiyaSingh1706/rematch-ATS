import { explainFit } from "./points.js";

// The same order as server/src/matching/rankPeople.js: people AI has read first, then the best fit.
function rankBy(matches, getFit) {
  const ranks = new Map();
  matches
    .map((match) => ({ match, fit: getFit(match) }))
    .sort(
      (a, b) =>
        b.match.readByAi - a.match.readByAi ||
        b.fit - a.fit ||
        (a.match.candidate._id < b.match.candidate._id ? -1 : 1),
    )
    .forEach(({ match }, index) => ranks.set(match._id, index + 1));
  return ranks;
}

const withoutPast = (match) => ({ ...match, scores: { ...match.scores, past: null } });

// "Did not pass the interview" is an opinion of an interviewer too, so here it only makes us unsure.
function withoutOpinion(match) {
  const isOpinion = match.blockerCheck.status === "still_applies" && match.application?.blocker?.type === "performance";
  return withoutPast(isOpinion ? { ...match, blockerCheck: { ...match.blockerCheck, status: "uncertain" } } : match);
}

/**
 * Puts everyone in order for these weights, right here in the browser. Each person also gets their place
 * without interview results, so you can see how much those old results matter.
 */
export function rankMatches(matches, weights) {
  const fitOf = (match) => explainFit(match, weights).fit;
  const versions = { now: (match) => match, withoutPast, withoutOpinion };
  const fits = {};
  const ranks = {};
  for (const [name, change] of Object.entries(versions)) {
    fits[name] = new Map(matches.map((match) => [match._id, fitOf(change(match))]));
    ranks[name] = rankBy(matches, (match) => fits[name].get(match._id));
  }
  return matches
    .map((match) => ({
      ...match,
      fit: fits.now.get(match._id),
      rank: ranks.now.get(match._id),
      withoutPast: { fit: fits.withoutPast.get(match._id), rank: ranks.withoutPast.get(match._id) },
      withoutOpinion: { fit: fits.withoutOpinion.get(match._id), rank: ranks.withoutOpinion.get(match._id) },
    }))
    .sort((a, b) => a.rank - b.rank);
}

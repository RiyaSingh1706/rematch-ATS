import { calculateFit } from "./finalFit.js";
import { rankPeople } from "./rankPeople.js";

/** Gives saved matches a new fit and rank for other weights. The scores stay the same, so this needs no AI. */
export function rerank(matches, weights) {
  return rankPeople(
    matches.map((match) => ({
      ...match,
      candidateId: String(match.candidateId),
      fit: calculateFit(match.scores, match.blockerCheck.status, weights),
    })),
  );
}

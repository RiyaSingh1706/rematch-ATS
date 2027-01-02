import { toShares } from "./weights.js";

const PARTS = [
  { part: "must", label: "Must-have skills" },
  { part: "nice", label: "Nice-to-have skills" },
  { part: "exp", label: "Years of experience" },
  { part: "sem", label: "Similar kind of work" },
];
const MUST_LIMIT = 0.5;
const MOST_WITHOUT_MUSTS = 59;

/**
 * Splits a score into points, so anyone can add them up and get the same number as the server.
 * This is the same sum as server/src/matching/finalFit.js. A test in the server compares the two.
 */
export function explainFit({ scores }, weights) {
  const shares = toShares(weights);
  const totalWeight = PARTS.filter(({ part }) => scores[part] != null).reduce((sum, { part }) => sum + shares[part], 0) || 1;
  const parts = PARTS.map(({ part, label }) => {
    if (scores[part] == null) return { part, label, points: null };
    const outOf = (100 * shares[part]) / totalWeight;
    return { part, label, outOf, points: outOf * scores[part] };
  });
  const total = parts.reduce((sum, { points }) => sum + (points ?? 0), 0);
  const isCapped = scores.must < MUST_LIMIT;
  const exact = isCapped ? Math.min(total, MOST_WITHOUT_MUSTS) : total;
  return { parts, total, isCapped, fit: Math.round(Number(exact.toFixed(6))) };
}

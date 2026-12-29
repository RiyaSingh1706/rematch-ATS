const PARTS = [
  { part: "must", label: "Must-have skills" },
  { part: "nice", label: "Nice-to-have skills" },
  { part: "exp", label: "Years of experience" },
  { part: "sem", label: "Similar kind of work" },
  { part: "past", label: "How it went last time" },
];
const BLOCKER_FACTORS = { resolved: 1, uncertain: 0.9, still_applies: 0.6 };
const MUST_LIMIT = 0.5;
const MOST_WITHOUT_MUSTS = 59;

/**
 * Splits a score into points, so anyone can add them up and get the same number as the server.
 * This is the same sum as server/src/matching/finalFit.js. A test in the server compares the two.
 */
export function explainFit({ scores, blockerCheck }, weights) {
  const known = PARTS.filter(({ part }) => scores[part] != null);
  const totalWeight = known.reduce((sum, { part }) => sum + weights[part], 0) || 1;
  const parts = PARTS.map(({ part, label }) => {
    if (scores[part] == null) return { part, label, points: null };
    const outOf = (100 * weights[part]) / totalWeight;
    return { part, label, outOf, points: outOf * scores[part] };
  });
  const total = parts.reduce((sum, { points }) => sum + (points ?? 0), 0);
  const factor = BLOCKER_FACTORS[blockerCheck.status];
  const isCapped = scores.must < MUST_LIMIT;
  const exact = isCapped ? Math.min(total * factor, MOST_WITHOUT_MUSTS) : total * factor;
  return { parts, total, factor, isCapped, fit: Math.round(Number(exact.toFixed(6))) };
}

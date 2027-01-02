// What counts in the score: what a person can do. Together they are 1, so skills are about half of it.
// What happened last time is not in here on purpose. See blockerCheck.js, and the README for the test behind it.
export const DEFAULT_WEIGHTS = { must: 8 / 15, nice: 2 / 15, exp: 3 / 15, sem: 2 / 15 };

const PARTS = Object.keys(DEFAULT_WEIGHTS);
const MIN_MUST_SCORE = 0.5;
const CAP_WITHOUT_MUSTS = 59;
export const GOOD_FIT = CAP_WITHOUT_MUSTS + 1; // nobody without half of the must-haves can reach this

const addUp = (getValue) => PARTS.reduce((sum, part) => sum + getValue(part), 0);

/**
 * The weights as shares that add up to 1. Roles from before also have a weight for history.
 * It is ignored, and the other parts keep their proportions.
 */
export function toShares(weights) {
  const total = addUp((part) => weights[part]);
  return total ? Object.fromEntries(PARTS.map((part) => [part, weights[part] / total])) : DEFAULT_WEIGHTS;
}

/** How well a person can do the job, from 0 to 100. Every part is a number from 0 to 1, or null when we do not know it. */
export function calculateFit(scores, weights = DEFAULT_WEIGHTS) {
  const shares = toShares(weights);
  const known = PARTS.filter((part) => scores[part] != null);
  const totalWeight = known.reduce((total, part) => total + shares[part], 0);
  const sum = known.reduce((total, part) => total + shares[part] * scores[part], 0);
  const fit = totalWeight ? (100 * sum) / totalWeight : 0;
  const capped = scores.must < MIN_MUST_SCORE ? Math.min(fit, CAP_WITHOUT_MUSTS) : fit;
  // Computers store 0.1 + 0.2 as 0.30000000000000004. toFixed removes that, so 74.5 always becomes 75.
  return Math.round(Number(capped.toFixed(6)));
}

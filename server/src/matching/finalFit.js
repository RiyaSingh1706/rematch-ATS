export const DEFAULT_WEIGHTS = { must: 0.4, nice: 0.1, exp: 0.15, sem: 0.1, past: 0.25 };

const BLOCKER_FACTORS = { resolved: 1, uncertain: 0.9, still_applies: 0.6 };
const MIN_MUST_SCORE = 0.5;
const CAP_WITHOUT_MUSTS = 59;
export const GOOD_FIT = CAP_WITHOUT_MUSTS + 1; // nobody without half of the must-haves can reach this

/**
 * The final score, from 0 to 100. Every part is a number from 0 to 1.
 * A part that is null is left out, and the other parts share its weight.
 */
export function calculateFit(scores, blockerStatus, weights = DEFAULT_WEIGHTS) {
  const parts = Object.keys(DEFAULT_WEIGHTS).filter((part) => scores[part] != null);
  const totalWeight = parts.reduce((total, part) => total + weights[part], 0);
  const sum = parts.reduce((total, part) => total + weights[part] * scores[part], 0);
  const average = totalWeight ? sum / totalWeight : 0;
  const fit = 100 * average * BLOCKER_FACTORS[blockerStatus];
  const capped = scores.must < MIN_MUST_SCORE ? Math.min(fit, CAP_WITHOUT_MUSTS) : fit;
  // Computers store 0.1 + 0.2 as 0.30000000000000004. toFixed removes that, so 74.5 always becomes 75.
  return Math.round(Number(capped.toFixed(6)));
}

/**
 * Our first score, with history inside it. The app does not use it any more. It stays here, unchanged,
 * because both rounds of the evaluation compared it with the other rankings, and they have to stay repeatable.
 */
export const FIRST_WEIGHTS = { must: 0.4, nice: 0.1, exp: 0.15, sem: 0.1, past: 0.25 };

const BLOCKER_FACTORS = { resolved: 1, uncertain: 0.9, still_applies: 0.6 };
const MIN_MUST_SCORE = 0.5;
const CAP_WITHOUT_MUSTS = 59;

/** A part that is null is left out, and the other parts share its weight. */
export function calculateFirstFit(scores, blockerStatus) {
  const parts = Object.keys(FIRST_WEIGHTS).filter((part) => scores[part] != null);
  const totalWeight = parts.reduce((total, part) => total + FIRST_WEIGHTS[part], 0);
  const sum = parts.reduce((total, part) => total + FIRST_WEIGHTS[part] * scores[part], 0);
  const fit = ((100 * sum) / totalWeight) * BLOCKER_FACTORS[blockerStatus];
  const capped = scores.must < MIN_MUST_SCORE ? Math.min(fit, CAP_WITHOUT_MUSTS) : fit;
  return Math.round(Number(capped.toFixed(6)));
}

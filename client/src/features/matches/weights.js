// Sliders work with whole percents. The server saves shares of 1, such as 0.4 for 40%.
export const PART_NAMES = ["must", "nice", "exp", "sem"];
export const DEFAULT_PERCENTS = { must: 54, nice: 13, exp: 20, sem: 13 };

const TOTAL = 100;

const mapParts = (getValue) => Object.fromEntries(PART_NAMES.map((part) => [part, getValue(part)]));

/** Shares that add up to 1. Older roles also have a weight for history, which does not count any more. */
export function toShares(weights) {
  const total = PART_NAMES.reduce((sum, part) => sum + weights[part], 0);
  return total ? mapParts((part) => weights[part] / total) : toWeights(DEFAULT_PERCENTS);
}

export const toWeights = (percents) => mapParts((part) => percents[part] / TOTAL);

export const isSame = (a, b) => PART_NAMES.every((part) => a[part] === b[part]);

// Rounds everything to whole numbers that still add up to the total: first round down, then give
// the points that are left to the parts that lost the most.
function roundTo(total, exact) {
  const parts = Object.keys(exact);
  const result = Object.fromEntries(parts.map((part) => [part, Math.floor(exact[part])]));
  const left = Math.round(total - parts.reduce((sum, part) => sum + result[part], 0));
  parts
    .toSorted((a, b) => exact[b] - result[b] - (exact[a] - result[a]))
    .slice(0, left)
    .forEach((part) => (result[part] += 1));
  return result;
}

export function toPercents(weights) {
  const shares = toShares(weights);
  return roundTo(TOTAL, mapParts((part) => Number((shares[part] * TOTAL).toFixed(6))));
}

/** Sets one slider and lets the others share what is left, so the total stays 100. */
export function moveSlider(percents, moved, value) {
  const others = PART_NAMES.filter((part) => part !== moved);
  const before = others.reduce((sum, part) => sum + percents[part], 0);
  const left = TOTAL - value;
  // They keep their proportions. When they are all 0, there is nothing to keep, so they share equally.
  const exact = Object.fromEntries(
    others.map((part) => [part, before ? (left * percents[part]) / before : left / others.length]),
  );
  return { ...roundTo(left, exact), [moved]: value };
}

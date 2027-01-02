import { DEFAULT_WEIGHTS, toShares } from "./finalFit.js";

const MIN_SAME_REASON = 3; // fewer than this can be a coincidence
const STEP = 0.1;
const HIGHEST_IMPORTANCE = 3;

const average = (numbers) => numbers.reduce((sum, number) => sum + number, 0) / numbers.length;
const isMost = (list, test) => list.filter(test).length > list.length / 2;

/** How often each reason was used, such as { too_senior: 3 }. */
export function countReasons(matches) {
  const counts = {};
  for (const { decision, dismissReason } of matches) {
    if (decision === "dismissed" && dismissReason) counts[dismissReason] = (counts[dismissReason] ?? 0) + 1;
  }
  return counts;
}

// One step above the normal weight and no further, so the same advice does not come back again and again.
function countMore(part, weights) {
  const to = Math.round((DEFAULT_WEIGHTS[part] + STEP) * 100) / 100;
  return toShares(weights)[part] < to ? { type: "weight", part, to } : null;
}

// Too senior or too junior. When the range of the role did not catch these people, the range is the problem.
function suggestYears(dismissed, role, weights, limit) {
  const known = dismissed.filter(({ yearsNow }) => yearsNow != null);
  if (!known.length) return null;
  const isOutside = ({ yearsNow }) => (limit === "maxYears" ? yearsNow > role.maxYears : yearsNow < role.minYears);
  if (role[limit] != null && isMost(known, isOutside)) return countMore("exp", weights);
  const years = known.map(({ yearsNow }) => yearsNow);
  return { type: "years", limit, current: role[limit] ?? null, from: Math.min(...years), to: Math.max(...years) };
}

// The share of people who show nothing for a requirement.
const missingShare = (matches, id) =>
  matches.length &&
  matches.filter(({ evidence }) => evidence.find((item) => item.requirementId === id)?.verdict === "not_evidenced")
    .length / matches.length;

function suggestSkills(dismissed, others, role, weights) {
  const [missing] = role.requirements
    .filter(({ kind, weight }) => kind === "nice" || weight < HIGHEST_IMPORTANCE)
    .map((requirement) => {
      const share = missingShare(dismissed, requirement.id);
      return { requirement, share, gap: share - missingShare(others, requirement.id) };
    })
    // Most dismissed people miss it, and the people you kept miss it less often.
    .filter(({ share, gap }) => share > 0.5 && gap > 0)
    .sort((a, b) => b.gap - a.gap);

  if (missing) {
    const { id, label, kind } = missing.requirement;
    return { type: "requirement", requirementId: id, label, change: kind === "nice" ? "make_must" : "more_important" };
  }
  const mustScore = (matches) => average(matches.map(({ scores }) => scores.must));
  return others.length && mustScore(dismissed) < mustScore(others) ? countMore("must", weights) : null;
}

/**
 * Looks for a pattern in why people were dismissed, and suggests one change to the role or the weights.
 * Returns null when there is no clear pattern. It is only advice: a person decides, and nothing changes by itself.
 */
export function suggestChange({ matches, role, weights }) {
  const counts = countReasons(matches);
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  const [reason, count] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0] ?? [];
  if (!reason || count < MIN_SAME_REASON || count < total / 2) return null;

  const dismissed = matches.filter((match) => match.decision === "dismissed" && match.dismissReason === reason);
  const others = matches.filter(({ decision }) => decision !== "dismissed");
  const suggest = {
    wrong_skills: () => suggestSkills(dismissed, others, role, weights),
    too_senior: () => suggestYears(dismissed, role, weights, "maxYears"),
    too_junior: () => suggestYears(dismissed, role, weights, "minYears"),
  }[reason]; // no weight or requirement can help with the other reasons
  const change = suggest?.();
  return change ? { reason, count, ...change } : null;
}

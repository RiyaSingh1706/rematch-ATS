const LEVELS = ["high", "medium", "low"];
const MAX_RESUME_AGE_MONTHS = 24;

/** A resume from before this day counts as old. */
export function oldResumeLimit(now = new Date()) {
  const limit = new Date(now);
  limit.setUTCMonth(limit.getUTCMonth() - MAX_RESUME_AGE_MONTHS);
  return limit;
}

function hasEnoughProof(requirements, evidence) {
  const proven = new Set(evidence.filter((item) => item.quote && item.verified && item.verdict !== "listed").map((item) => item.requirementId));
  const musts = requirements.filter(({ kind }) => kind === "must");
  return musts.filter(({ id }) => proven.has(id)).length >= musts.length / 2;
}

/** How sure we are about a score. It says how good our information is, not how good the person is. */
export function rateConfidence({ candidate, application, resumeDate, requirements, evidence, now = new Date() }) {
  const reasons = [];
  if (!resumeDate) reasons.push("We do not know how old the resume is.");
  else if (resumeDate < oldResumeLimit(now)) reasons.push("The resume is more than 2 years old.");
  if (candidate.profileStatus !== "reviewed") reasons.push("Nobody has checked the profile yet.");
  if (application?.rating == null && !application?.notes?.trim()) reasons.push("There are no interview ratings or notes.");
  if (!hasEnoughProof(requirements, evidence)) reasons.push("Fewer than half of the must-haves have a quote as proof.");

  // Each reason lowers the level by one, and low is the lowest.
  return { confidence: LEVELS[Math.min(reasons.length, LEVELS.length - 1)], confidenceReasons: reasons };
}

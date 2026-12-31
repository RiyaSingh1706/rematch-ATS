const DAY = 24 * 60 * 60 * 1000;

/** The reasons to leave someone out, in the order we check them, with the words we show. */
export const EXCLUDED_REASONS = {
  do_not_contact: "Asked us not to contact them",
  consent_withdrawn: "Took back their consent",
  consent_expired: "Consent has expired",
  asked_to_wait: "Asked us to come back later",
  recently_contacted: "Contacted recently",
  conduct: "Conduct concern on record",
  already_hired: "Already hired",
  in_process: "In another hiring process now",
  same_role: "Already applied to this role",
};

/**
 * Decides if a person may be in the ranking at all.
 * Returns the first reason to leave them out, or null when they may take part.
 */
export function findExclusion({ candidate, applications, roleId, cooldownDays = 90, now = new Date() }) {
  const { doNotContact, consent, lastContactedAt, contactAfter } = candidate;
  if (doNotContact) return "do_not_contact";
  if (consent?.status === "withdrawn") return "consent_withdrawn";
  if (consent?.expiresAt && consent.expiresAt <= now) return "consent_expired";
  if (contactAfter && contactAfter > now) return "asked_to_wait";
  if (lastContactedAt && now - lastContactedAt < cooldownDays * DAY) return "recently_contacted";

  // Every application counts here, not only the latest one.
  const some = (test) => applications.some(test);
  if (some(({ blocker }) => blocker?.type === "conduct")) return "conduct";
  if (some(({ outcome }) => outcome === "hired")) return "already_hired";
  if (some(({ outcome }) => outcome === "active")) return "in_process";
  if (roleId && some(({ jobId }) => jobId && String(jobId) === String(roleId))) return "same_role";
  return null;
}

import { oldResumeLimit } from "../matching/confidence.js";
import { Application } from "../models/Application.js";
import { Candidate } from "../models/Candidate.js";
import { HEALTH_PROBLEMS } from "../models/constants.js";

// The same conditions count the people on the dashboard and filter the list, so both always agree.
const MATCHES = {
  no_consent: () => ({ "consent.status": { $nin: ["granted", "withdrawn"] } }),
  consent_expired: (now) => ({ "consent.status": { $ne: "withdrawn" }, "consent.expiresAt": { $lte: now } }),
  old_resume: (now) => ({
    $or: [{ "resume.uploadedAt": { $exists: false } }, { "resume.uploadedAt": { $lt: oldResumeLimit(now) } }],
  }),
  not_reviewed: () => ({ profileStatus: { $ne: "reviewed" } }),
};

/** Finds candidates with one kind of gap. Not for "reason_not_checked", which is about an application. */
export const healthMatch = (problem, now = new Date()) => MATCHES[problem](now);

/** Applications where AI suggested why somebody was not hired, and no person has confirmed it. */
export const REASON_NOT_CHECKED = { "blocker.confirmed": false };

export async function countHealth(now = new Date()) {
  const counts = await Promise.all(
    HEALTH_PROBLEMS.map(async (problem) =>
      problem === "reason_not_checked"
        ? (await Application.distinct("candidateId", REASON_NOT_CHECKED)).length
        : Candidate.countDocuments(healthMatch(problem, now)),
    ),
  );
  return Object.fromEntries(HEALTH_PROBLEMS.map((problem, i) => [problem, counts[i]]));
}

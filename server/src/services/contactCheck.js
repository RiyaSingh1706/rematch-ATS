import { env } from "../config/env.js";
import { EXCLUDED_REASONS, findExclusion } from "../matching/eligibility.js";
import { Application } from "../models/Application.js";
import { Candidate } from "../models/Candidate.js";
import { Match } from "../models/Match.js";
import { Role } from "../models/Role.js";

/**
 * May we write to this person about this role now? Returns null when we may, or the reason as a sentence.
 * Things change after a match, so ask this before drafting, before approving and before sending.
 */
export async function findContactProblem({ candidateId, roleId, step = 1 }) {
  const [candidate, applications, role, match] = await Promise.all([
    Candidate.findById(candidateId, "doNotContact consent lastContactedAt contactAfter").lean(),
    Application.find({ candidateId }, "jobId outcome blocker.type").lean(),
    Role.findById(roleId, "status").lean(),
    Match.findOne({ candidateId, roleId }, "decision").sort({ createdAt: -1 }).lean(),
  ]);
  if (!candidate) return "This person is not in the pool any more.";
  if (role?.status !== "open") return "This role is not open any more.";
  if (match?.decision !== "shortlisted") return "This person is not on the shortlist.";

  const reason = findExclusion({
    candidate,
    applications,
    roleId,
    // A follow-up always comes soon after our own first email.
    cooldownDays: step === 1 ? env.COOLDOWN_DAYS : 0,
  });
  return reason && `We may not write to this person: ${EXCLUDED_REASONS[reason].toLowerCase()}.`;
}

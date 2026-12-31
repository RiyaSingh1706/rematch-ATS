import { Outreach } from "../models/Outreach.js";

// Everything that has not gone out yet.
export const UNSENT = ["draft", "approved", "scheduled", "failed"];

/** Stops every unsent email that fits the filter. AI also stops writing or checking them. */
export function cancelEmails(filter, reason, session) {
  return Outreach.updateMany(
    { ...filter, status: { $in: UNSENT } },
    { $set: { status: "cancelled", cancelReason: reason, work: null }, $unset: { scheduledFor: 1, problem: 1 } },
    { session },
  );
}

/** Stops all emails to one person, for every role. */
export const cancelEmailsOf = (candidateId, reason, session) => cancelEmails({ candidateId }, reason, session);

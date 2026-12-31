import { REPLIES } from "../models/constants.js";

// What the screen shows for a message, and how to find the messages in each state.
// "ready" means that both checks passed and a person has to approve it.
const DRAFT = { status: "draft", work: null };

export const QUEUES = {
  ready: { ...DRAFT, "checks.passed": true },
  needs_fix: { ...DRAFT, "checks.passed": false },
  approved: { status: "approved" },
  scheduled: { status: "scheduled" },
  sent: { status: "sent" },
  failed: { status: "failed" },
  replied: { "reply.status": { $in: REPLIES } },
};

export function messageState({ status, work, checks, problem }) {
  if (work) return work;
  if (status !== "draft") return status;
  if (checks.passed) return "ready";
  return problem?.code ? "stuck" : "needs_fix";
}

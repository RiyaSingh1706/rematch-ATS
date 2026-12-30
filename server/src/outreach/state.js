// What the screen shows for a message, and how to find the messages in each state.
// "ready" means that both checks passed and a person has to approve it.
const DRAFT = { status: "draft", work: null };

export const QUEUES = {
  ready: { ...DRAFT, "checks.passed": true },
  needs_fix: { ...DRAFT, "checks.passed": false },
  approved: { status: "approved" },
};

export function messageState({ status, work, checks, problem }) {
  if (work) return work;
  if (status !== "draft") return status;
  if (checks.passed) return "ready";
  return problem?.code ? "stuck" : "needs_fix";
}

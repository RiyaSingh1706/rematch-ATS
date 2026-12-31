import { formatDateTime } from "../../lib/format.js";
import { CANCEL_REASONS } from "../../lib/labels.js";

const FOLLOW_UP_DAYS = { 2: 4, 3: 10 }; // the server has the same days

/** Is this email leaving at this moment? Then the screen keeps asking until it is out. */
export const isLeaving = ({ state, scheduledFor }) => state === "scheduled" && new Date(scheduledFor) <= Date.now() + 1000;

/** One line for the timeline: when it went out, when it will, or why it will not. */
export function describeWhen({ step, state, scheduledFor, sentAt, cancelReason }) {
  if (state === "sent") return formatDateTime(sentAt);
  if (state === "cancelled") return CANCEL_REASONS[cancelReason];
  if (state === "failed") return "Open it to see why";
  if (isLeaving({ state, scheduledFor })) return "Leaving now";
  if (state === "scheduled") return `Goes out ${formatDateTime(scheduledFor)}`;
  return step === 1 ? "Goes out when you send it" : `${FOLLOW_UP_DAYS[step]} days after the first email`;
}

/** The answer of this person, wherever in the three emails it was saved. */
export const findReply = (steps) => steps.find(({ reply }) => reply && reply.status !== "none")?.reply;

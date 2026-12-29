import { Badge } from "../../components/Badge.jsx";
import { BLOCKER_CHECKS, CONFIDENCE, DECISIONS, DISMISS_REASONS } from "../../lib/labels.js";

const CHECK_TONES = { resolved: "accent", uncertain: "warn", still_applies: "danger" };
const CONFIDENCE_TONES = { high: "accent", medium: "neutral", low: "warn" };

export const BlockerBadge = ({ status }) => <Badge tone={CHECK_TONES[status]}>{BLOCKER_CHECKS[status]}</Badge>;

export const ConfidenceBadge = ({ level }) => <Badge tone={CONFIDENCE_TONES[level]}>{CONFIDENCE[level]}</Badge>;

/** Shows nothing while nobody has decided. */
export function DecisionBadge({ match: { decision, dismissReason } }) {
  if (decision === "shortlisted") return <Badge tone="accent">{DECISIONS.shortlisted}</Badge>;
  if (decision !== "dismissed") return null;
  return <Badge>{[DECISIONS.dismissed, DISMISS_REASONS[dismissReason]].filter(Boolean).join(": ")}</Badge>;
}

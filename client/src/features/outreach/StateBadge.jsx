import { Badge } from "../../components/Badge.jsx";
import { EMAIL_STATES } from "../../lib/labels.js";

const TONES = { ready: "accent", approved: "accent", scheduled: "accent", sent: "accent", needs_fix: "warn", stuck: "danger", failed: "danger" };

export const StateBadge = ({ state }) => <Badge tone={TONES[state]}>{EMAIL_STATES[state]}</Badge>;

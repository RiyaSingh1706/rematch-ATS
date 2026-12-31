export const STAGES = ["applied", "screen", "interview", "final", "offer"];

export const OUTCOMES = ["rejected", "withdrawn", "stalled", "offer_declined", "hired", "active"];

export const BLOCKER_TYPES = [
  "runner_up",
  "role_closed",
  "no_response",
  "skill_gap",
  "experience_gap",
  "compensation",
  "location",
  "notice_period",
  "candidate_withdrew",
  "performance",
  "conduct",
  "unknown",
];

export const PROFILE_STATUSES = ["pending", "extracted", "reviewed", "failed"];

export const CONSENT_STATUSES = ["granted", "unknown", "withdrawn"];

export const WORK_MODES = ["onsite", "hybrid", "remote"];

export const ROLE_STATUSES = ["draft", "open", "closed"];

export const REQUIREMENT_KINDS = ["must", "nice"];

export const DECISIONS = ["new", "shortlisted", "dismissed"];

export const DISMISS_REASONS = ["wrong_skills", "too_senior", "too_junior", "location", "in_contact", "other"];

export const TONES = ["warm", "direct", "brief"];

export const OUTREACH_STATUSES = ["draft", "approved", "scheduled", "sent", "failed", "cancelled"];

export const REPLIES = ["interested", "not_now", "declined"];

// Why an email will not go out: we stopped it, they answered, they used the link, or we blocked contact.
export const CANCEL_REASONS = ["recruiter", "reply", "opt_out", "do_not_contact"];

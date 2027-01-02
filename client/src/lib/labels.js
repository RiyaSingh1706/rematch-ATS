// The words people see for the codes stored in the database.

export const BLOCKERS = {
  runner_up: "Runner-up",
  role_closed: "Role closed",
  no_response: "We never replied",
  skill_gap: "Missing a skill",
  experience_gap: "Not enough experience",
  compensation: "Pay did not match",
  location: "Location",
  notice_period: "Notice period",
  candidate_withdrew: "Candidate withdrew",
  performance: "Interview performance",
  conduct: "Conduct concern",
  unknown: "Not recorded",
};

export const STAGES = {
  applied: "Applied",
  screen: "Screen",
  interview: "Interview",
  final: "Final round",
  offer: "Offer",
};

export const OUTCOMES = {
  rejected: "Rejected",
  withdrawn: "Withdrawn",
  stalled: "Stalled",
  offer_declined: "Offer declined",
  hired: "Hired",
  active: "In progress",
};

export const TEAMS = {
  backend: "Backend",
  frontend: "Frontend",
  data: "Data",
  devops: "DevOps",
  product: "Product",
  design: "Design",
};

export const WORK_MODES = {
  onsite: "On site",
  hybrid: "Hybrid",
  remote: "Remote",
};

export const ROLE_STATUSES = {
  draft: "Draft",
  open: "Open",
  closed: "Closed",
};

export const BLOCKER_CHECKS = {
  resolved: "Good to contact now",
  uncertain: "Ask first",
  still_applies: "Old reason still applies",
};

export const CONFIDENCE = {
  high: "Very sure",
  medium: "Fairly sure",
  low: "Not very sure",
};

export const VERDICTS = {
  met: "yes",
  adjacent: "partly",
  listed: "only listed, no proof",
  not_evidenced: "not found",
};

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

export const DECISIONS = {
  new: "Not decided",
  shortlisted: "Shortlisted",
  dismissed: "Dismissed",
};

export const DISMISS_REASONS = {
  wrong_skills: "Wrong skills",
  too_senior: "Too senior",
  too_junior: "Too junior",
  location: "Location",
  in_contact: "Already in contact",
  other: "Something else",
};

export const TONES = {
  warm: "Warm",
  direct: "Direct",
  brief: "Brief",
};

export const EMAIL_STEPS = {
  1: "First email",
  2: "Follow-up, day 4",
  3: "Follow-up, day 10",
};

export const EMAIL_STATES = {
  writing: "Being written",
  checking: "Being checked",
  stuck: "AI could not finish",
  needs_fix: "Needs a fix",
  ready: "Ready to approve",
  approved: "Approved",
  scheduled: "Scheduled",
  sent: "Sent",
  failed: "Not sent",
  cancelled: "Cancelled",
};

export const REPLIES = {
  interested: "Interested",
  not_now: "Not now",
  declined: "Not interested",
};

export const CANCEL_REASONS = {
  recruiter: "Cancelled by us",
  reply: "They replied",
  opt_out: "They opted out",
  do_not_contact: "Contact is not allowed",
};

export const FUNNEL_STEPS = {
  surfaced: "Found by a match",
  shortlisted: "Shortlisted",
  contacted: "Emailed",
  replied: "Replied",
  interested: "Interested",
};

// Gaps in what we know about a person. The same words are used on the dashboard and in the filter.
export const HEALTH_PROBLEMS = {
  no_consent: "No consent on record",
  consent_expired: "Consent has expired",
  old_resume: "Resume older than 2 years",
  not_reviewed: "Profile not reviewed",
  reason_not_checked: "Old reason not confirmed",
};

export const GRADES = {
  3: "Great",
  2: "Good",
  1: "Weak",
  0: "No",
};

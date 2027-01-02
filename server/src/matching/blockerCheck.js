import { findLineWith } from "./quotes.js";
import { canonicalSkill } from "./skills.js";

const LAKH = 100_000;
const OTHER_CITY_NAMES = { bangalore: "bengaluru", gurgaon: "gurugram", bombay: "mumbai", madras: "chennai", calcutta: "kolkata" };

const resolved = (reason) => ({ status: "resolved", reason });
const uncertain = (reason) => ({ status: "uncertain", reason });
const stillApplies = (reason) => ({ status: "still_applies", reason });

function checkSkill({ blocker, application, candidate, role }) {
  if (!blocker.skill) return uncertain("A skill was missing, but nobody wrote down which one.");
  const skill = canonicalSkill(blocker.skill);
  const isRequired = role.requirements.some(
    ({ kind, canonical, label }) => kind === "must" && (canonical === skill || findLineWith(label, skill)),
  );
  if (!isRequired) return resolved(`They lacked ${skill}, and this role does not require it.`);

  // Only a resume from after that application can show that they learned it since.
  const endedAt = application.closedAt ?? application.appliedAt;
  const hasNewerResume = candidate.resume?.uploadedAt > endedAt;
  const hasSkill = candidate.profile?.skills?.some(({ canonical }) => canonical === skill);
  if (hasNewerResume && hasSkill) return resolved(`They lacked ${skill} then, and their newer resume shows it.`);
  return stillApplies(`They lacked ${skill}, and this role requires it.`);
}

function checkExperience({ role, yearsNow }) {
  if (role.minYears == null) return resolved("They had too little experience, and this role sets no minimum.");
  if (yearsNow == null) return uncertain("They had too little experience, and we do not know their years today.");
  const now = `about ${yearsNow} years now, and this role asks for ${role.minYears}`;
  return yearsNow >= role.minYears
    ? resolved(`They had too little experience then. They have ${now}.`)
    : stillApplies(`They still have too little experience: ${now}.`);
}

// Finds "Expected 25 LPA" in the note. LPA means lakh rupees a year.
function expectedPay(detail) {
  const match = /\bexpect(?:ed|s|ing)?\s+(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(?:lpa|lakhs?)\b/i.exec(detail ?? "");
  return match ? Number(match[1]) * LAKH : null;
}

function checkPay({ blocker, role }) {
  const expected = expectedPay(blocker.detail);
  const isInRupees = !role.currency || role.currency === "INR";
  if (expected == null || role.compMax == null || !isInRupees) {
    return uncertain("Pay was the problem, and we cannot compare it with this role.");
  }
  return role.compMax > expected
    ? resolved("Pay was the problem, and this role can pay more than they expected.")
    : uncertain("Pay was the problem, and this role does not pay more than they expected then.");
}

function cityName(location) {
  const city = location.split(",")[0].trim().toLowerCase();
  return OTHER_CITY_NAMES[city] ?? city;
}

function withKnownCityNames(location) {
  return location.toLowerCase().replace(/\p{L}+/gu, (word) => OTHER_CITY_NAMES[word] ?? word);
}

function checkLocation({ candidate, role }) {
  if (role.workMode === "remote") return resolved("Location was the problem, and this role is remote.");
  if (!role.location || !candidate.location) {
    return uncertain("Location was the problem, and we do not know both places.");
  }
  // A role can name more than one city, such as "Pune or Mumbai".
  return findLineWith(withKnownCityNames(role.location), cityName(candidate.location))
    ? resolved(`Location was the problem, and this role is in ${candidate.location}.`)
    : stillApplies(`Location was the problem. This role is in ${role.location}, and they are in ${candidate.location}.`);
}

const CHECKS = {
  runner_up: () => resolved("They were a close second. The role was filled, so nothing blocks them now."),
  role_closed: () => resolved("The earlier role was closed. It was not because of them."),
  no_response: () => resolved("We never replied to them. It was not because of them."),
  skill_gap: checkSkill,
  experience_gap: checkExperience,
  compensation: checkPay,
  location: checkLocation,
  notice_period: () => uncertain("Their notice period was too long. Ask how long it is now."),
  candidate_withdrew: () => uncertain("They stepped out last time. Ask if they are interested now."),
  unknown: () => uncertain("Nobody wrote down why they were not hired."),
  performance: () => stillApplies("They did not pass the interview."),
  conduct: () => stillApplies("There is a conduct concern on record."), // the gate already leaves these out
};

/**
 * Tests whether the reason someone was not hired last time still matters for this role.
 * This is advice for the recruiter about contacting them. It does not change the score or the order.
 */
export function checkBlocker({ application, candidate, role, yearsNow }) {
  if (!application) return resolved("They have not applied before, so nothing blocks them.");
  const { blocker } = application;
  if (!blocker) return CHECKS.unknown();

  const result = CHECKS[blocker.type]({ blocker, application, candidate, role, yearsNow });
  const isAiGuess = blocker.source === "ai" && !blocker.confirmed;
  if (isAiGuess && result.status === "resolved") {
    return uncertain(`${result.reason} But AI suggested this blocker, and nobody has confirmed it.`);
  }
  return result;
}

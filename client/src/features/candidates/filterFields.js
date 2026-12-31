import { BLOCKERS, HEALTH_PROBLEMS, OUTCOMES, STAGES, TEAMS } from "../../lib/labels.js";

const IS_OR_NOT = { is: "is", not: "is not" };
const CONTAINS_OR_NOT = { contains: "contains", not: "does not contain" };
const MIN_OR_MAX = { min: "at least", max: "at most" };

// To add a filter: add it here, and to listSchema in the server's routes/candidates.js.
export const FILTER_FIELDS = {
  skill: { label: "Skill", operators: CONTAINS_OR_NOT },
  title: { label: "Job title", operators: CONTAINS_OR_NOT },
  city: { label: "City", operators: CONTAINS_OR_NOT },
  tag: { label: "Team", operators: IS_OR_NOT, options: TEAMS },
  blocker: { label: "Why not hired", operators: IS_OR_NOT, options: BLOCKERS },
  stage: { label: "Got to", operators: { is: "is", min: "at least" }, options: STAGES },
  outcome: { label: "Outcome", operators: IS_OR_NOT, options: OUTCOMES },
  rating: { label: "Rating", operators: MIN_OR_MAX, range: { min: 1, max: 5, step: 0.1 } },
  health: { label: "Missing or old", operators: { is: "is" }, options: HEALTH_PROBLEMS },
  years: { label: "Years of experience", operators: MIN_OR_MAX, range: { min: 0, max: 60, step: 0.5 } },
};

export function newFilter(field = "skill") {
  return { field, operator: Object.keys(FILTER_FIELDS[field].operators)[0], value: "" };
}

// A half-filled row stays in the panel but is not applied yet.
export function isComplete({ field, value }) {
  const { options, range } = FILTER_FIELDS[field];
  if (options) return Object.hasOwn(options, value);
  if (range) return value !== "" && Number(value) >= range.min && Number(value) <= range.max;
  return value.trim() !== "";
}

// "is" and "contains" are the normal case, so they keep the URL short: ?skill=react&rating.min=4
export function toParam({ field, operator, value }) {
  const isPlain = operator === "is" || operator === "contains";
  return [isPlain ? field : `${field}.${operator}`, value.trim()];
}

export function fromParam([key, value]) {
  const [field, suffix] = key.split(".");
  if (!Object.hasOwn(FILTER_FIELDS, field)) return null;
  const filter = { ...newFilter(field), value };
  if (suffix) filter.operator = suffix;
  else if (FILTER_FIELDS[field].range) return null;
  const isKnown = Object.hasOwn(FILTER_FIELDS[field].operators, filter.operator);
  return isKnown && isComplete(filter) ? filter : null;
}

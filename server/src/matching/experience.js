const YEAR = 365.25 * 24 * 60 * 60 * 1000;
const UNKNOWN_YEARS_SCORE = 0.5;

/**
 * An estimate of a person's experience today: the years in their resume plus the time since then.
 * Returns null when we never knew their years.
 */
export function estimateYearsNow(totalYears, resumeDate, now = new Date()) {
  if (totalYears == null) return null;
  const yearsSince = resumeDate ? Math.max(0, now - resumeDate) / YEAR : 0;
  return Math.round((totalYears + yearsSince) * 10) / 10;
}

/** 1 inside the range the role asks for. Too little costs 0.2 a year, too much only 0.1 a year. */
export function experienceScore(yearsNow, { minYears, maxYears }) {
  if (minYears == null && maxYears == null) return 1;
  if (yearsNow == null) return UNKNOWN_YEARS_SCORE;
  if (minYears != null && yearsNow < minYears) return Math.max(0, 1 - 0.2 * (minYears - yearsNow));
  if (maxYears != null && yearsNow > maxYears) return Math.max(0.5, 1 - 0.1 * (yearsNow - maxYears));
  return 1;
}

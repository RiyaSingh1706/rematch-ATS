const DAY = 24 * 60 * 60 * 1000;

// Counted from the moment the first email went out.
export const FOLLOW_UP_DAYS = { 2: 4, 3: 10 };
// A follow-up that was approved late must not arrive right after another one.
const DAYS_BETWEEN = 2;

const latest = (...dates) => new Date(Math.max(...dates.filter(Boolean)));

/** When a follow-up goes out: on its own day, but never in the past and never close to the email before it. */
export function followUpDate({ step, firstSentAt, lastSentAt, now = new Date() }) {
  return latest(
    now,
    new Date(firstSentAt.getTime() + FOLLOW_UP_DAYS[step] * DAY),
    lastSentAt && new Date(lastSentAt.getTime() + DAYS_BETWEEN * DAY),
  );
}

/**
 * The daily limit counts the last 24 hours. Returns null when there is room, or the moment there is room again.
 * "sentTimes" are the emails of the last 24 hours, in any order.
 */
export function limitEndsAt({ sentTimes, limit, now = new Date() }) {
  const recent = sentTimes.filter((time) => now - time < DAY).sort((a, b) => b - a);
  // Room comes when fewer than "limit" emails are younger than a day.
  return recent.length < limit ? null : new Date(recent[limit - 1].getTime() + DAY);
}

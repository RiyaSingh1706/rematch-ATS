const STAGE_SCORES = { applied: 0.2, screen: 0.4, interview: 0.6, final: 0.85, offer: 1 };

/** The application that tells us where things ended: the most recent one. */
export function latestApplication(applications) {
  return applications.reduce((latest, one) => (!latest || one.appliedAt > latest.appliedAt ? one : latest), null);
}

/**
 * How far the person got last time and how interviewers rated them, from 0 to 1.
 * Returns null when nobody interviewed them, because that says nothing about the person.
 * Interviewers can be unfair, so treat this as a hint and not as the truth.
 */
export function pastScore(application) {
  if (application?.rating == null) return null;
  return 0.5 * STAGE_SCORES[application.stageReached] + (0.5 * (application.rating - 1)) / 4;
}

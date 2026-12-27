const STAGE_SCORES = { applied: 0.2, screen: 0.4, interview: 0.6, final: 0.85, offer: 1 };

/** The application that tells us where things ended: the most recent one. */
export function latestApplication(applications) {
  return applications.reduce((latest, one) => (!latest || one.appliedAt > latest.appliedAt ? one : latest), null);
}

/** How far the person got last time and how interviewers rated them, from 0 to 1. */
export function pastScore(application) {
  // Someone whose resume we have but who never applied counts like a new applicant.
  const stage = STAGE_SCORES[application?.stageReached ?? "applied"];
  if (application?.rating == null) return stage;
  return 0.5 * stage + (0.5 * (application.rating - 1)) / 4;
}

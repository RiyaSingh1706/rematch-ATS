import { isInSource } from "../matching/quotes.js";
import { canonicalSkill } from "../matching/skills.js";
import { Application } from "../models/Application.js";
import { suggestBlocker as askAi } from "../services/aiClient.js";

/** Reads the interviewer's notes and suggests why the person was not hired. A human still has to confirm it. */
export async function suggestBlocker(job) {
  const application = await Application.findById(job.payload.applicationId);
  if (!application?.notes || application.blocker) return { action: "skipped" };

  const { jobTitle, stageReached, outcome, notes } = application;
  const answer = await askAi({ job_title: jobTitle, stage: stageReached, outcome, notes });

  const isBacked = isInSource(notes, answer.quote) && (answer.type !== "skill_gap" || answer.skill);
  const blocker = isBacked
    ? {
        type: answer.type,
        detail: answer.detail.trim().slice(0, 500),
        ...(answer.type === "skill_gap" && { skill: canonicalSkill(answer.skill) }),
      }
    : { type: "unknown", detail: "The notes do not give a clear reason." };

  // Only if nobody has filled it in while the AI was reading.
  await Application.updateOne(
    { _id: application._id, blocker: null },
    { blocker: { ...blocker, source: "ai", confirmed: false } },
    { runValidators: true },
  );
  return { action: "suggested", type: blocker.type };
}

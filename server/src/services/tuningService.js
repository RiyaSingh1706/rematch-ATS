import { countReasons, suggestChange } from "../matching/feedback.js";
import { rerank } from "../matching/rerank.js";
import { AppError } from "../middleware/errors.js";
import { Match } from "../models/Match.js";
import { MatchRun, UNFINISHED } from "../models/MatchRun.js";
import { Role } from "../models/Role.js";
import { getLatestRun } from "./matchRunService.js";

async function findRole(id) {
  const role = await Role.findById(id).lean();
  if (!role) throw new AppError(404, "ROLE_NOT_FOUND", "This role does not exist.");
  return role;
}

/** Saves new weights for a role and ranks the people of its latest run again, from the saved scores. */
export async function saveWeights(roleId, weights) {
  await findRole(roleId);
  const run = await getLatestRun(roleId);
  if (UNFINISHED.includes(run?.status)) {
    throw new AppError(409, "RUN_BUSY", "The match is still running. Change the weights when it has finished.");
  }

  // The time of the last change stays the same, because the role still asks for the same things.
  await Role.updateOne({ _id: roleId }, { $set: { weights } }, { timestamps: false });
  if (!run) return { weights, run: null };

  const matches = await Match.find({ runId: run._id }, "candidateId readByAi scores blockerCheck").lean();
  if (matches.length) {
    await Match.bulkWrite(
      rerank(matches, weights).map(({ _id, fit, rank }) => ({
        updateOne: { filter: { _id }, update: { $set: { fit, rank } } },
      })),
    );
  }
  return { weights, run: await MatchRun.findByIdAndUpdate(run._id, { weights }, { returnDocument: "after" }) };
}

/** Shortlists or dismisses people, or takes that back with "new". */
export async function decideMatches(ids, { decision, dismissReason }) {
  const wanted = [...new Set(ids)];
  if ((await Match.countDocuments({ _id: { $in: wanted } })) !== wanted.length) {
    throw new AppError(404, "MATCH_NOT_FOUND", "This result is not there any more. Refresh the page.");
  }
  await Match.updateMany(
    { _id: { $in: wanted } },
    decision === "dismissed" ? { $set: { decision, dismissReason } } : { $set: { decision }, $unset: { dismissReason: 1 } },
  );
  return Match.find({ _id: { $in: wanted } }, "decision dismissReason").lean();
}

/** Why people were dismissed for this role, and one change that could help, or null. */
export async function getFeedback(roleId) {
  const role = await findRole(roleId);
  const run = await getLatestRun(roleId);
  if (!run) return { reasons: {}, suggestion: null };

  const matches = await Match.find(
    { runId: run._id }, "decision dismissReason yearsNow scores.must evidence.requirementId evidence.verdict",
  ).lean();
  // After a change to the role, these results are old. Wait for the next run before giving more advice.
  const isOutOfDate = run.startedAt && role.updatedAt > run.startedAt;
  return {
    reasons: countReasons(matches),
    suggestion: isOutOfDate ? null : suggestChange({ matches, role, weights: role.weights }),
  };
}

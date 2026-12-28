import { AppError } from "../middleware/errors.js";
import { BackgroundJob } from "../models/BackgroundJob.js";
import { Match } from "../models/Match.js";
import { MatchRun, UNFINISHED } from "../models/MatchRun.js";
import { Role } from "../models/Role.js";

const DUPLICATE = 11000;

/** Starts a match for an open role. When one is already busy, that one is returned. */
export async function startMatchRun(roleId) {
  const role = await Role.findById(roleId, "status").lean();
  if (!role) throw new AppError(404, "ROLE_NOT_FOUND", "This role does not exist.");
  if (role.status !== "open") throw new AppError(409, "NOT_OPEN", "Publish this role first.");

  let run;
  try {
    run = await MatchRun.create({ roleId });
  } catch (err) {
    if (err.code !== DUPLICATE) throw err;
    return MatchRun.findOne({ roleId, status: { $in: UNFINISHED } });
  }
  try {
    await BackgroundJob.create({ type: "run_match", payload: { runId: run._id } });
  } catch (err) {
    await run.deleteOne(); // without its job it would wait forever
    throw err;
  }
  return run;
}

/** The newest run of a role, or null when there never was one. */
export function getLatestRun(roleId) {
  return MatchRun.findOne({ roleId }).sort({ createdAt: -1 });
}

/** The people in a run, best first. Anyone who has opted out since then is not shown any more. */
export async function listMatches(runId) {
  if (!(await MatchRun.exists({ _id: runId }))) {
    throw new AppError(404, "RUN_NOT_FOUND", "This ranking does not exist.");
  }
  const matches = await Match.find({ runId })
    .sort({ rank: 1 })
    .populate("candidateId", "name currentTitle location doNotContact")
    .populate("applicationId", "blocker.type stageReached rating jobTitle appliedAt")
    .lean();

  const items = matches
    .filter(({ candidateId }) => candidateId && !candidateId.doNotContact)
    .map(({ candidateId: candidate, applicationId: application, ...match }) => ({
      ...match,
      candidate,
      application: application ?? null,
    }));
  return { items, total: items.length, page: 1, pageSize: items.length };
}

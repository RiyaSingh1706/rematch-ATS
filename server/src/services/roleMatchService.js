import { env } from "../config/env.js";
import { EXCLUDED_REASONS, findExclusion } from "../matching/eligibility.js";
import { GOOD_FIT } from "../matching/finalFit.js";
import { AppError } from "../middleware/errors.js";
import { Application } from "../models/Application.js";
import { BackgroundJob } from "../models/BackgroundJob.js";
import { Candidate } from "../models/Candidate.js";
import { UNFINISHED } from "../models/MatchRun.js";
import { Role } from "../models/Role.js";
import { RoleMatch } from "../models/RoleMatch.js";

const DUPLICATE = 11000;

/** The first reason why this person may not be matched now, for any role or for one, or null. */
export const findReason = (candidate, applications, roleId) =>
  findExclusion({ candidate, applications, roleId, cooldownDays: env.COOLDOWN_DAYS });

/** Checks one person against all open roles, in the background. A check that is already waiting is not doubled. */
export async function startRoleCheck(candidateId, startedBy, session) {
  if (!(await Candidate.exists({ _id: candidateId }).session(session ?? null))) {
    throw new AppError(404, "CANDIDATE_NOT_FOUND", "This candidate does not exist.");
  }
  // After an application closes we always look again, because an older check did not know about it.
  const isFree = startedBy === "asked" ? { status: { $nin: UNFINISHED } } : {};
  try {
    await RoleMatch.updateOne(
      { candidateId, ...isFree },
      { $set: { status: "queued", startedBy }, $unset: { error: 1 } },
      { upsert: true, session },
    );
  } catch (err) {
    if (err.code === DUPLICATE && startedBy === "asked") return;
    throw err;
  }
  await BackgroundJob.create([{ type: "match_candidate", payload: { candidateId: String(candidateId) } }], { session });
}

/** The latest check of one person. Who may be contacted is tested again now, because that can change. */
export async function getRoleMatches(candidateId) {
  const [candidate, applications, check] = await Promise.all([
    Candidate.findById(candidateId, "doNotContact consent lastContactedAt contactAfter").lean(),
    Application.find({ candidateId }, "jobId outcome blocker.type").lean(),
    RoleMatch.findOne({ candidateId }).lean(),
  ]);
  if (!candidate) throw new AppError(404, "CANDIDATE_NOT_FOUND", "This candidate does not exist.");

  const reason = findReason(candidate, applications);
  if (reason) return { check: null, items: [], total: 0, excludedReason: EXCLUDED_REASONS[reason] };
  if (!check) return { check: null, items: [], total: 0, excludedReason: null };

  const { items, ...rest } = check;
  const roles = await Role.find({ _id: { $in: items.map(({ roleId }) => roleId) }, status: "open" }, "title location workMode").lean();
  const byId = new Map(roles.map((role) => [String(role._id), role]));
  const fitting = items
    .filter(({ roleId, fit }) => byId.has(String(roleId)) && fit >= GOOD_FIT)
    .map(({ roleId, ...item }) => ({ ...item, role: byId.get(String(roleId)) }));
  return { check: rest, items: fitting, total: fitting.length, excludedReason: null };
}

const isWorthACall = ({ blockerCheck }) => blockerCheck.status !== "still_applies";

/** People whose application closed lately, who fit another open role, and whose old reason does not stand in the way. */
export async function findFreshFits(since) {
  const checks = await RoleMatch.find(
    { startedBy: "application_closed", status: "done", checkedAt: { $gte: since }, items: { $elemMatch: { fit: { $gte: GOOD_FIT }, "blockerCheck.status": { $ne: "still_applies" } } } },
    "candidateId",
  )
    .sort({ checkedAt: -1 })
    .limit(20)
    .populate("candidateId", "name")
    .lean();
  const found = await Promise.all(
    checks
      .filter(({ candidateId }) => candidateId)
      .map(async ({ candidateId: { _id, name } }) => ({ _id, name, roles: (await getRoleMatches(_id)).items.filter(isWorthACall).length })),
  );
  return found.filter(({ roles }) => roles);
}

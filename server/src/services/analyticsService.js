import { Application } from "../models/Application.js";
import { Candidate } from "../models/Candidate.js";
import { Match } from "../models/Match.js";
import { MatchRun } from "../models/MatchRun.js";
import { Outreach } from "../models/Outreach.js";
import { Role } from "../models/Role.js";
import { QUEUES } from "../outreach/state.js";
import { countFunnel } from "./funnel.js";
import { countHealth } from "./poolHealth.js";
import { findFreshFits } from "./roleMatchService.js";

// These reasons never block anyone again (see matching/blockerCheck.js), so these people deserve a second look.
const PAST_REASONS = ["runner_up", "role_closed", "no_response"];
const DAY = 24 * 60 * 60 * 1000;
const FRESH_DAYS = 30;

const pair = { roleId: "$roleId", candidateId: "$candidateId" };

// One line for each person and role. The newest match has the decision that counts now.
const findPairs = () =>
  Match.aggregate([
    { $sort: { createdAt: 1, _id: 1 } },
    { $group: { _id: pair, decision: { $last: "$decision" } } },
    { $project: { _id: 0, roleId: "$_id.roleId", candidateId: "$_id.candidateId", decision: 1 } },
  ]);

const findFirstEmails = () => Outreach.find({ step: 1 }, "roleId candidateId status").lean();
const findReplies = () => Outreach.find(QUEUES.replied, "roleId candidateId reply.status").lean();

/** Everyone with at least one application that ended for this reason, the same as the filter in the list. */
async function countBlockers() {
  const blockers = await Application.aggregate([
    { $match: { "blocker.type": { $exists: true } } },
    { $group: { _id: { type: "$blocker.type", candidateId: "$candidateId" } } },
    { $group: { _id: "$_id.type", people: { $sum: 1 } } },
    { $sort: { people: -1, _id: 1 } },
  ]);
  return blockers.map(({ _id: type, people }) => ({ type, people, isPast: PAST_REASONS.includes(type) }));
}

const countSecondLook = async () => (await Application.distinct("candidateId", { "blocker.type": { $in: PAST_REASONS } })).length;

// Open roles whose ranking is missing, failed, or older than the last change to the role.
async function findRolesToRun() {
  const [roles, runs] = await Promise.all([
    Role.find({ status: "open" }, "title updatedAt").sort({ updatedAt: -1 }).lean(),
    MatchRun.aggregate([
      { $sort: { createdAt: 1 } },
      { $group: { _id: "$roleId", status: { $last: "$status" }, startedAt: { $last: "$startedAt" } } },
    ]),
  ]);
  const latest = new Map(runs.map((run) => [String(run._id), run]));
  return roles.flatMap(({ _id, title, updatedAt }) => {
    const run = latest.get(String(_id));
    if (!run) return [{ _id, title, why: "never" }];
    if (run.status === "failed") return [{ _id, title, why: "failed" }];
    return run.status === "done" && updatedAt > run.startedAt ? [{ _id, title, why: "changed" }] : [];
  });
}

// Counts people, not emails, the same as the lists on the Outreach page.
async function countEmails() {
  const names = ["ready", "needs_fix", "failed"];
  const groups = await Promise.all(
    names.map((name) => Outreach.aggregate([{ $match: QUEUES[name] }, { $group: { _id: pair } }])),
  );
  return Object.fromEntries(names.map((name, i) => [name, groups[i].length]));
}

/** Everything on the dashboard. All numbers are counted from saved data at this moment. */
export async function getOverview(now = new Date()) {
  const [matches, firstEmails, replies, roles, people, blockers, health, rolesToRun, emails, freshFits, secondLook] = await Promise.all([
    findPairs(),
    findFirstEmails(),
    findReplies(),
    Role.find({}, "title status").sort({ updatedAt: -1 }).lean(),
    Candidate.estimatedDocumentCount(),
    countBlockers(),
    countHealth(now),
    findRolesToRun(),
    countEmails(),
    findFreshFits(new Date(now - FRESH_DAYS * DAY)),
    countSecondLook(),
  ]);
  const funnel = countFunnel({ matches, firstEmails, replies, roles });
  return { people, secondLook, funnel, blockers, health, attention: { rolesToRun, emails, freshFits } };
}

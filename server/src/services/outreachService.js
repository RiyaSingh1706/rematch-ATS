import { randomBytes } from "node:crypto";
import mongoose from "mongoose";
import { env } from "../config/env.js";
import { AppError } from "../middleware/errors.js";
import { Application } from "../models/Application.js";
import { BackgroundJob } from "../models/BackgroundJob.js";
import { Candidate } from "../models/Candidate.js";
import { Match } from "../models/Match.js";
import { MatchRun } from "../models/MatchRun.js";
import { Outreach } from "../models/Outreach.js";
import { Role } from "../models/Role.js";
import { buildFacts } from "../outreach/facts.js";
import { buildFooter } from "../outreach/footer.js";
import { findRuleProblems, wordLimit } from "../outreach/rules.js";
import { messageState, QUEUES } from "../outreach/state.js";
import { findContactProblem } from "./contactCheck.js";

const STEPS = [1, 2, 3];
const DUPLICATE = 11000;
const EDITABLE = ["draft", "approved"];

const changed = () => new AppError(409, "MESSAGE_CHANGED", "This email has changed. Refresh the page to see the new text.");

async function findMessage(id) {
  const message = await Outreach.findById(id).lean();
  if (!message) throw new AppError(404, "MESSAGE_NOT_FOUND", "This email does not exist.");
  return message;
}

async function collectFacts(match, user) {
  if (!env.COMPANY_NAME) {
    throw new AppError(409, "NO_COMPANY_NAME", "Add COMPANY_NAME to server/.env and restart the server. Every email needs it.");
  }
  const [candidate, application, role, run] = await Promise.all([
    Candidate.findById(match.candidateId, "name profile.experience profile.skills").lean(),
    // Only these two fields are read, so notes and ratings are not even in memory here.
    match.applicationId && Application.findById(match.applicationId, "jobTitle appliedAt").lean(),
    Role.findById(match.roleId, "title location workMode requirements").lean(),
    MatchRun.findById(match.runId, "requirements").lean(),
  ]);
  return buildFacts({
    candidate,
    application,
    role,
    match,
    requirements: run?.requirements ?? [],
    recruiterName: user.name,
    companyName: env.COMPANY_NAME,
  });
}

export const queueCheck = (messages) =>
  BackgroundJob.create({
    type: "check_outreach",
    payload: { messages: messages.map(({ _id, version }) => ({ id: _id, version })) },
  });

const queueWriting = (ids) => BackgroundJob.create({ type: "write_outreach", payload: { ids } });

const findFirstEmail = ({ candidateId, roleId }) => Outreach.findOne({ candidateId, roleId }).sort({ step: 1 }).lean();

async function startForPerson(match, { tone, user }) {
  const { _id: matchId, candidateId, roleId } = match;
  const existing = await findFirstEmail(match);
  if (existing) return { existing };

  const problem = await findContactProblem({ candidateId, roleId });
  if (problem) return { problem };

  const facts = await collectFacts(match, user);
  let messages;
  try {
    messages = await Outreach.insertMany(
      STEPS.map((step) => ({
        matchId, candidateId, roleId, step, tone, facts,
        work: "writing",
        unsubscribeToken: randomBytes(32).toString("base64url"),
      })),
    );
  } catch (err) {
    if (err.code !== DUPLICATE) throw err;
    return { existing: await findFirstEmail(match) }; // two clicks at the same time
  }
  const ids = messages.map(({ _id }) => _id);
  try {
    await queueWriting(ids);
  } catch (err) {
    await Outreach.deleteMany({ _id: { $in: ids } }); // without the job they would wait forever
    throw err;
  }
  return { created: messages[0] };
}

/**
 * Starts the three emails for each shortlisted person. AI writes them in the background.
 * Returns the first email of each person, and who was skipped and why.
 */
export async function startOutreach(matchIds, options) {
  const matches = await Match.find({ _id: { $in: matchIds } }).populate("candidateId", "name").lean();
  if (matches.length !== new Set(matchIds).size) {
    throw new AppError(404, "MATCH_NOT_FOUND", "This result is not there any more. Refresh the page.");
  }

  const items = [];
  const skipped = [];
  for (const { candidateId: person, ...match } of matches) {
    const { created, existing, problem } = person
      ? await startForPerson({ ...match, candidateId: person._id }, options)
      : { problem: "This person is not in the pool any more." };
    if (problem) skipped.push({ name: person?.name ?? "Unknown", reason: problem });
    else items.push({ _id: (created ?? existing)._id, name: person.name, isNew: Boolean(created) });
  }
  // For one person, the reason is the whole answer.
  if (matchIds.length === 1 && skipped.length) throw new AppError(409, "MAY_NOT_CONTACT", skipped[0].reason);
  return { items, skipped };
}

/** One row for each person and role, with the state of their three emails. */
export async function listOutreach({ queue, roleId, page, pageSize }) {
  const inRole = roleId ? { roleId: new mongoose.Types.ObjectId(roleId) } : {};
  const countPeople = async (filter) => {
    const [result] = await Outreach.aggregate([
      { $match: { ...inRole, ...filter } },
      { $group: { _id: { roleId: "$roleId", candidateId: "$candidateId" } } },
      { $count: "total" },
    ]);
    return result?.total ?? 0;
  };

  const [groups, all, ...queueCounts] = await Promise.all([
    Outreach.aggregate([
      { $match: { ...inRole, ...(queue && QUEUES[queue]) } },
      { $group: { _id: { roleId: "$roleId", candidateId: "$candidateId" }, startedAt: { $min: "$createdAt" } } },
      { $sort: { startedAt: -1, "_id.candidateId": 1 } },
      { $skip: (page - 1) * pageSize },
      { $limit: pageSize },
    ]),
    countPeople({}),
    ...Object.values(QUEUES).map(countPeople),
  ]);
  const counts = { all, ...Object.fromEntries(Object.keys(QUEUES).map((name, i) => [name, queueCounts[i]])) };

  // A row always shows all three emails, also when only one of them is in this queue.
  const messages = groups.length
    ? await Outreach.find({ $or: groups.map(({ _id }) => _id) }, "candidateId roleId step status work checks problem updatedAt")
        .sort({ step: 1 })
        .populate("candidateId", "name currentTitle")
        .populate("roleId", "title")
        .lean()
    : [];
  const items = groups.map(({ _id }) => {
    const own = messages.filter(
      ({ candidateId, roleId: role }) =>
        String(candidateId?._id) === String(_id.candidateId) && String(role?._id) === String(_id.roleId),
    );
    return {
      candidate: own[0]?.candidateId ?? null,
      role: own[0]?.roleId ?? null,
      messages: own.map((message) => ({ _id: message._id, step: message.step, state: messageState(message) })),
    };
  });
  return { items: items.filter(({ messages: own }) => own.length), total: queue ? counts[queue] : all, page, pageSize, counts };
}

/** One email with everything around it: the person, the role, and the other two steps. */
export async function getMessage(id) {
  const message = await findMessage(id);
  const { candidateId, roleId, step, unsubscribeToken, ...rest } = message;
  const [candidate, role, siblings] = await Promise.all([
    Candidate.findById(candidateId, "name email currentTitle").lean(),
    Role.findById(roleId, "title").lean(),
    Outreach.find({ candidateId, roleId }, "step status work checks problem").sort({ step: 1 }).lean(),
  ]);
  return {
    ...rest,
    step,
    candidate,
    role,
    companyName: env.COMPANY_NAME,
    state: messageState(message),
    wordLimit: wordLimit(step),
    footer: buildFooter(env.CLIENT_URL, unsubscribeToken),
    steps: siblings.map((sibling) => ({ _id: sibling._id, step: sibling.step, state: messageState(sibling) })),
  };
}

// Changes a message only when it is still the one the recruiter was looking at.
async function changeMessage(message, version, update) {
  if (message.work === "writing") throw new AppError(409, "MESSAGE_BUSY", "AI is writing this email now. Wait until it is done.");
  if (!EDITABLE.includes(message.status)) throw new AppError(409, "MESSAGE_LOCKED", "This email can not be changed any more.");
  const saved = await Outreach.findOneAndUpdate(
    { _id: message._id, version, status: { $in: EDITABLE }, work: { $ne: "writing" } },
    update,
    { returnDocument: "after" },
  ).lean();
  if (!saved) throw changed();
  return saved;
}

const BACK_TO_DRAFT = { approvedBy: 1, approvedAt: 1, problem: 1 };

/** What to save after the first check. AI checks the facts only when the rules are fine, to save its limit. */
export function afterRuleCheck({ step, subject, body, facts }) {
  const problems = findRuleProblems({ step, subject, body, facts });
  return {
    work: problems.length ? null : "checking",
    factsUsed: [],
    checks: { passed: false, issues: problems.map((text) => ({ kind: "rule", text })) },
  };
}

/** Saves a new text. An approved email becomes a draft again, and both checks run again. */
export async function editMessage(id, { subject, body, version }) {
  const message = await findMessage(id);
  if (subject === message.subject && body === message.body) return getMessage(id);

  const saved = await changeMessage(message, version, {
    $set: { subject, body, status: "draft", ...afterRuleCheck({ ...message, subject, body }) },
    $inc: { version: 1 },
    $unset: BACK_TO_DRAFT,
  });
  if (saved.work) await queueCheck([saved]);
  return getMessage(id);
}

/** Lets AI write this one email again, with fresh facts. The old text stays until the new one is there. */
export async function rewriteMessage(id, { tone, version, user }) {
  const message = await findMessage(id);
  const { candidateId, roleId, step } = message;
  const problem = await findContactProblem({ candidateId, roleId, step });
  if (problem) throw new AppError(409, "MAY_NOT_CONTACT", problem);

  const match = await Match.findOne({ candidateId, roleId }).sort({ createdAt: -1 }).lean();
  const facts = await collectFacts(match, user);
  await changeMessage(message, version, {
    $set: { tone, facts, matchId: match._id, status: "draft", work: "writing", "checks.passed": false },
    $inc: { version: 1 },
    $unset: BACK_TO_DRAFT,
  });
  await queueWriting([message._id]);
  return getMessage(id);
}

/** Runs both checks again, for when AI was too busy the first time. */
export async function recheckMessage(id, { version }) {
  const message = await findMessage(id);
  if (message.status !== "draft") throw new AppError(409, "MESSAGE_LOCKED", "Only a draft can be checked again.");
  const saved = await changeMessage(message, version, { $set: afterRuleCheck(message), $unset: { problem: 1 } });
  if (saved.work) await queueCheck([saved]);
  return getMessage(id);
}

/** A person says yes to exactly the text they saw. Refused while any check fails. */
export async function approveMessage(id, { version, user }) {
  const message = await findMessage(id);
  if (message.status === "approved" && message.version === version) return getMessage(id); // clicked twice
  if (message.status !== "draft") throw new AppError(409, "MESSAGE_LOCKED", "This email can not be approved any more.");
  if (message.version !== version) throw changed();
  if (message.work || !message.checks.passed) {
    throw new AppError(409, "CHECKS_NOT_PASSED", "This email can not be approved before both checks pass.");
  }
  const problem = await findContactProblem(message);
  if (problem) throw new AppError(409, "MAY_NOT_CONTACT", problem);

  const saved = await Outreach.findOneAndUpdate(
    { _id: id, version, status: "draft", work: null, "checks.passed": true },
    { $set: { status: "approved", approvedBy: user._id, approvedAt: new Date() }, $unset: { problem: 1 } },
  );
  if (!saved) throw changed();
  return getMessage(id);
}

/** The gate before sending. Only an approved email gets past it. The sending itself comes in module 8. */
export async function sendMessage(id) {
  const message = await findMessage(id);
  if (message.status !== "approved") {
    throw new AppError(409, "NOT_APPROVED", "A person has to approve this email before it can be sent.");
  }
  throw new AppError(501, "SENDING_NOT_READY", "Sending is not built yet. This email is approved and waits.");
}

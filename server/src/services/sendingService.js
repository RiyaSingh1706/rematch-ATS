import mongoose from "mongoose";
import { env } from "../config/env.js";
import { AppError } from "../middleware/errors.js";
import { BackgroundJob } from "../models/BackgroundJob.js";
import { Candidate } from "../models/Candidate.js";
import { Outreach } from "../models/Outreach.js";
import { missingSettings } from "../outreach/mail.js";
import { followUpDate } from "../outreach/schedule.js";
import { writeAudit } from "./writeAudit.js";
import { cancelEmails } from "./cancelEmails.js";
import { findContactProblem } from "./contactCheck.js";

const DAY = 24 * 60 * 60 * 1000;

// Either everything inside is saved, or nothing is.
const together = (work) => mongoose.connection.transaction(work);

const changed = () => new AppError(409, "MESSAGE_CHANGED", "This email has changed. Refresh the page to see it as it is now.");
const locked = (message) => new AppError(409, "MESSAGE_LOCKED", message);
const sameSequence = ({ candidateId, roleId }) => ({ candidateId, roleId });

async function findMessage(id) {
  const message = await Outreach.findById(id).lean();
  if (!message) throw new AppError(404, "MESSAGE_NOT_FOUND", "This email does not exist.");
  return message;
}

async function mustBeAllowed(message) {
  const problem = await findContactProblem(message);
  if (problem) throw new AppError(409, "MAY_NOT_CONTACT", problem);
}

const findFirst = (message) => Outreach.findOne({ ...sameSequence(message), step: 1 }).lean();

const touchFirst = (message, session) =>
  Outreach.findOneAndUpdate({ ...sameSequence(message), step: 1 }, { $set: { updatedAt: new Date() } }, { session }).lean();

/** For the banner: where emails go now, and what is still missing. */
export async function getSending() {
  return {
    mode: env.SEND_MODE,
    testInbox: env.SEND_MODE === "test" ? env.TEST_INBOX : undefined,
    missing: missingSettings(env),
    dailyLimit: env.DAILY_SEND_LIMIT,
    sentToday: await Outreach.countDocuments({ status: "sent", sentAt: { $gt: new Date(Date.now() - DAY) } }),
    canSkipTime: canSkipTime(),
  };
}

/** Puts an email in the queue. Both changes are saved together, so no email can wait without its job. */
export async function putInQueue(filter, { at, set = {} }, session) {
  const saved = await Outreach.findOneAndUpdate(
    filter,
    { $set: { ...set, status: "scheduled", scheduledFor: at }, $unset: { problem: 1, sending: 1 } },
    { returnDocument: "after", session },
  ).lean();
  if (saved) await BackgroundJob.create([{ type: "send_email", payload: { id: saved._id }, runAfter: at }], { session });
  return saved;
}

/**
 * A person says yes to exactly the text they saw. Refused while any check fails.
 * A follow-up goes on the schedule at once when the first email is already out.
 */
export async function approveMessage(id, { version, user }) {
  const message = await findMessage(id);
  if (["approved", "scheduled"].includes(message.status) && message.version === version) return; // clicked twice
  if (message.status !== "draft") throw locked("This email can not be approved any more.");
  if (message.version !== version) throw changed();
  if (message.work || !message.checks.passed) {
    throw new AppError(409, "CHECKS_NOT_PASSED", "This email can not be approved before both checks pass.");
  }
  await mustBeAllowed(message);

  await together(async (session) => {
    const filter = { _id: id, version, status: "draft", work: null, "checks.passed": true };
    const approval = { approvedBy: user._id, approvedAt: new Date() };
    // The first email may be going out at this very moment. Touching it makes the two changes wait for each
    // other, so this follow-up is always put on the schedule, either here or by the job that sends the first one.
    const first = message.step > 1 && (await touchFirst(message, session));
    const saved = first?.sentAt
      ? await putInQueue(filter, { at: followUpDate({ step: message.step, firstSentAt: first.sentAt }), set: approval }, session)
      : await Outreach.findOneAndUpdate(filter, { $set: { ...approval, status: "approved" }, $unset: { problem: 1 } }, { session });
    if (!saved) throw changed();
    await writeAudit({ userId: user._id, action: "email_approved", entity: "outreach", entityId: id, meta: { version } }, session);
  });
}

/** Sends an approved first email, or tries a failed email again. A second click changes nothing. */
export async function sendMessage(id, { version, user }) {
  const message = await findMessage(id);
  if (["scheduled", "sent"].includes(message.status)) return;
  if (!["approved", "failed"].includes(message.status)) {
    throw new AppError(409, "NOT_APPROVED", "A person has to approve this email before it can be sent.");
  }
  if (message.version !== version) throw changed();
  if (message.step > 1 && !(await findFirst(message))?.sentAt) {
    throw new AppError(409, "FIRST_EMAIL_NOT_SENT", "A follow-up goes out by itself, some days after the first email.");
  }
  const missing = missingSettings(env);
  if (missing.length) {
    throw new AppError(409, "EMAIL_NOT_SET_UP", `Add ${missing.join(", ")} to server/.env and restart the server.`);
  }
  await mustBeAllowed(message);

  await together(async (session) => {
    const filter = { _id: id, version, status: message.status, approvedAt: { $ne: null }, "sending.jobId": null };
    const saved = await putInQueue(filter, { at: new Date() }, session);
    if (!saved) return; // the other click was first
    await writeAudit({ userId: user._id, action: "email_send_requested", entity: "outreach", entityId: id, meta: { version } }, session);
  });
}

// Stopping the first email also stops the follow-ups, because they make no sense without it.
const thisAndLater = (message) => ({
  ...sameSequence(message),
  step: message.step === 1 ? { $gte: 1 } : message.step,
});

export async function cancelMessage(id, { user }) {
  const message = await findMessage(id);
  if (message.status === "cancelled") return;
  if (message.status === "sent" || message.sending?.jobId) throw locked("This email has gone out already.");
  await together(async (session) => {
    await cancelEmails({ ...thisAndLater(message), "sending.jobId": null }, "recruiter", session);
    await writeAudit({ userId: user._id, action: "email_cancelled", entity: "outreach", entityId: id }, session);
  });
}

/** Takes back our own cancelling. The email becomes a draft, so a person has to approve it again. */
export async function restoreMessage(id, { user }) {
  const message = await findMessage(id);
  if (message.status !== "cancelled") return;
  if (message.cancelReason !== "recruiter") throw locked("This email was stopped because of the person, so it stays cancelled.");
  await mustBeAllowed(message);
  await together(async (session) => {
    const restored = await Outreach.updateMany(
      { ...thisAndLater(message), status: "cancelled", cancelReason: "recruiter" },
      { $set: { status: "draft" }, $unset: { cancelReason: 1, approvedBy: 1, approvedAt: 1 } },
      { session },
    );
    if (!restored.modifiedCount) throw changed();
    await writeAudit({ userId: user._id, action: "email_restored", entity: "outreach", entityId: id }, session);
  });
}

/** Saves what the person answered and stops the follow-ups. Can be corrected later. */
export async function recordReply(id, { status, note, returnAt, user }) {
  const message = await findMessage(id);
  if (message.status !== "sent") throw new AppError(409, "NOT_SENT", "This email has not been sent, so nobody can have answered it.");
  await together(async (session) => {
    // One answer for each person and role, so a corrected one replaces the old one.
    await Outreach.updateMany({ ...sameSequence(message), _id: { $ne: id } }, { $set: { reply: { status: "none" } } }, { session });
    await Outreach.updateOne({ _id: id }, { $set: { reply: { status, note, at: new Date(), returnAt } } }, { session });
    await cancelEmails(sameSequence(message), "reply", session);
    await Candidate.updateOne(
      { _id: message.candidateId },
      returnAt ? { $set: { contactAfter: returnAt } } : { $unset: { contactAfter: 1 } },
      { session },
    );
    await writeAudit({ userId: user._id, action: "reply_recorded", entity: "outreach", entityId: id, meta: { status, returnAt } }, session);
  });
}

// Only on your own computer and only while emails go to the test inbox.
const canSkipTime = () => env.NODE_ENV === "development" && env.SEND_MODE === "test";

/**
 * For testing: acts as if the days until the next follow-up have passed. It moves this person's emails
 * back in time instead of changing the clock, so the days between them stay right.
 */
export async function skipToNextFollowUp(id) {
  if (!canSkipTime()) throw new AppError(404, "NOT_FOUND", "This only works in development and in test mode.");
  const sequence = sameSequence(await findMessage(id));
  const waiting = await Outreach.find({ ...sequence, status: "scheduled", "sending.jobId": null }).sort({ scheduledFor: 1 }).lean();
  const wait = waiting.length ? waiting[0].scheduledFor - Date.now() : 0;
  if (wait <= 0) throw new AppError(409, "NOTHING_WAITS", "No follow-up is waiting for its day.");

  const back = (field) => [{ $set: { [field]: { $subtract: [`$${field}`, wait] } } }];
  const options = { updatePipeline: true };
  await together(async (session) => {
    await Outreach.updateMany({ ...sequence, sentAt: { $ne: null } }, back("sentAt"), { ...options, session });
    await Outreach.updateMany({ ...sequence, status: "scheduled" }, back("scheduledFor"), { ...options, session });
    await BackgroundJob.updateMany(
      { type: "send_email", status: "queued", "payload.id": { $in: waiting.map(({ _id }) => _id) } },
      back("runAfter"),
      { ...options, session },
    );
  });
}

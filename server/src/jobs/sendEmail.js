import mongoose from "mongoose";
import { env } from "../config/env.js";
import { AppError } from "../middleware/errors.js";
import { Candidate } from "../models/Candidate.js";
import { Outreach } from "../models/Outreach.js";
import { buildMail, missingSettings } from "../outreach/mail.js";
import { followUpDate, limitEndsAt } from "../outreach/schedule.js";
import { MAYBE_SENT } from "../outreach/smtpProblem.js";
import { writeAudit } from "../services/writeAudit.js";
import { findContactProblem } from "../services/contactCheck.js";
import { sendMail } from "../services/mailer.js";
import { putInQueue } from "../services/sendingService.js";

const DAY = 24 * 60 * 60 * 1000;

const findSequence = ({ candidateId, roleId }) => Outreach.find({ candidateId, roleId }).sort({ step: 1 }).lean();

// Is there a reason to send it later? Returns the new moment, or null.
async function findLaterDate(message, sequence, now) {
  const recent = await Outreach.find({ status: "sent", sentAt: { $gt: new Date(now - DAY) } }, "sentAt").lean();
  const freeAt = limitEndsAt({ sentTimes: recent.map(({ sentAt }) => sentAt), limit: env.DAILY_SEND_LIMIT, now });
  if (freeAt) return freeAt;
  if (message.step === 1) return null;

  const sent = sequence.map(({ sentAt }) => sentAt).filter(Boolean);
  const day = followUpDate({ step: message.step, firstSentAt: sequence[0].sentAt, lastSentAt: new Date(Math.max(...sent)), now });
  return day > now ? day : null;
}

/** Everything that follows from a sent email is saved together: the status, the date and the follow-ups. */
async function saveSent(message, sequence, { mailId, previewUrl }) {
  const now = new Date();
  await mongoose.connection.transaction(async (session) => {
    await Outreach.updateOne(
      { _id: message._id },
      // It did go out, so this is true also when somebody cancelled it in the last second.
      { $set: { status: "sent", sentAt: now, mailId, previewUrl }, $unset: { sending: 1, scheduledFor: 1, problem: 1, cancelReason: 1 } },
      { session },
    );
    await Candidate.updateOne({ _id: message.candidateId }, { $set: { lastContactedAt: now } }, { session });
    if (message.step === 1) {
      for (const { _id, step } of sequence.slice(1)) {
        // Only the approved ones. The others are put on the schedule when somebody approves them.
        await putInQueue({ _id, status: "approved" }, { at: followUpDate({ step, firstSentAt: now, now }) }, session);
      }
    }
    const meta = { step: message.step, mode: env.SEND_MODE };
    await writeAudit({ userId: message.approvedBy, action: "email_sent", entity: "outreach", entityId: message._id, meta }, session);
  });
}

const release = (id) => Outreach.updateOne({ _id: id }, { $unset: { sending: 1 } });

/**
 * Sends one email at most once. Before anything leaves, the email is marked with this job's id, and only
 * one job can do that. If we stop halfway, the mark is still there, and a person decides what to do.
 */
export async function sendEmail({ _id: jobId, payload }) {
  const message = await Outreach.findById(payload.id).lean();
  if (message?.status !== "scheduled") return { skipped: "not scheduled" };
  if (message.sending?.jobId) {
    if (String(message.sending.jobId) !== String(jobId)) return { skipped: "another job has it" };
    throw new AppError(502, MAYBE_SENT.code, MAYBE_SENT.message); // our own earlier try never finished
  }
  const now = new Date();
  if (message.scheduledFor > now) return { skipped: "moved to a later day" };

  const missing = missingSettings(env);
  if (missing.length) throw new AppError(409, "EMAIL_NOT_SET_UP", `Add ${missing.join(", ")} to server/.env and restart the server.`);

  const sequence = await findSequence(message);
  const later = await findLaterDate(message, sequence, now);
  if (later) {
    await mongoose.connection.transaction((session) =>
      putInQueue({ _id: message._id, version: message.version, status: "scheduled", "sending.jobId": null }, { at: later }, session),
    );
    return { postponedTo: later };
  }

  const claimed = await Outreach.findOneAndUpdate(
    { _id: message._id, version: message.version, status: "scheduled", approvedAt: { $ne: null }, "sending.jobId": null },
    { $set: { sending: { jobId, startedAt: now } } },
    { returnDocument: "after" },
  ).lean();
  if (!claimed) return { skipped: "changed in the meantime" };

  let mail;
  try {
    // The last look, right before it leaves. Much can change between approving and sending.
    const problem = await findContactProblem(claimed);
    if (problem) throw new AppError(409, "MAY_NOT_CONTACT", problem);
    const candidate = await Candidate.findById(claimed.candidateId, "name email").lean();
    mail = buildMail({ message: claimed, candidate, firstMailId: claimed.step > 1 && sequence[0].mailId, settings: env });
  } catch (err) {
    await release(claimed._id); // nothing has left yet
    throw err;
  }

  let receipt;
  try {
    receipt = await sendMail(mail);
  } catch (err) {
    if (!err.maybeSent) await release(claimed._id);
    throw err;
  }
  await saveSent(claimed, sequence, receipt);
  return { sent: true };
}

/** Tells the screen why it did not go out. After the last try, only a person can send it again. */
export async function noteSendProblem({ payload }, error, isTryingAgain) {
  await Outreach.updateOne(
    { _id: payload.id, status: "scheduled" },
    isTryingAgain
      ? { $set: { problem: error } }
      : { $set: { status: "failed", problem: error }, $unset: { sending: 1, scheduledFor: 1 } },
  );
}

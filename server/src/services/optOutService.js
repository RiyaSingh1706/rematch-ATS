import mongoose from "mongoose";
import { env } from "../config/env.js";
import { AppError } from "../middleware/errors.js";
import { Candidate } from "../models/Candidate.js";
import { Outreach } from "../models/Outreach.js";
import { writeAudit } from "./writeAudit.js";
import { cancelEmailsOf } from "./cancelEmails.js";

const REASON = "Opted out with the link in an email.";

async function findByToken(token) {
  const message = await Outreach.findOne({ unsubscribeToken: token }, "candidateId").lean();
  const candidate = message && (await Candidate.findById(message.candidateId, "doNotContact").lean());
  if (!candidate) throw new AppError(404, "LINK_NOT_FOUND", "This link does not work any more.");
  return { message, candidate };
}

/** For the page behind the link. It changes nothing, and it never says whose link this is. */
export async function getOptOut(token) {
  const { candidate } = await findByToken(token);
  return { companyName: env.COMPANY_NAME, isOptedOut: candidate.doNotContact };
}

/** Never write to this person again, and stop everything that still waits. Doing it twice is fine. */
export async function optOut(token) {
  const { message, candidate } = await findByToken(token);
  await mongoose.connection.transaction(async (session) => {
    await cancelEmailsOf(candidate._id, "opt_out", session);
    const { modifiedCount } = await Candidate.updateOne(
      { _id: candidate._id, doNotContact: false },
      { $set: { doNotContact: true, doNotContactReason: REASON } },
      { session },
    );
    if (modifiedCount) {
      const meta = { outreachId: message._id };
      await writeAudit({ action: "opted_out", entity: "candidate", entityId: candidate._id, meta }, session);
    }
  });
  return { companyName: env.COMPANY_NAME, isOptedOut: true };
}

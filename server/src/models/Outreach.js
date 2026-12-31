import mongoose from "mongoose";
import { CANCEL_REASONS, OUTREACH_STATUSES, REPLIES, TONES } from "./constants.js";

const { Schema } = mongoose;

// One email to one person about one role. Step 1 is the first email, and steps 2 and 3 are follow-ups.
const outreachSchema = new Schema(
  {
    matchId: { type: Schema.Types.ObjectId, ref: "Match", required: true },
    candidateId: { type: Schema.Types.ObjectId, ref: "Candidate", required: true },
    roleId: { type: Schema.Types.ObjectId, ref: "Role", required: true },
    step: { type: Number, enum: [1, 2, 3], required: true },
    tone: { type: String, enum: TONES, default: "warm" },
    subject: { type: String, default: "" },
    body: { type: String, default: "" },
    // Goes up with every new text, so a check or an approval can never belong to an older text.
    version: { type: Number, default: 0 },

    // Everything the writer and the checker may know. "mention" is what the email has to say word for word.
    facts: [{ _id: false, id: String, text: String, mention: String }],
    factsUsed: [String], // ids of the facts that the checker found in the text
    checks: {
      passed: { type: Boolean, default: false },
      issues: [{ _id: false, kind: { type: String, enum: ["rule", "claim"] }, text: String }],
    },

    status: { type: String, enum: OUTREACH_STATUSES, default: "draft" },
    work: { type: String, enum: ["writing", "checking", null], default: null }, // what AI is doing now
    problem: { code: String, message: String }, // why it could not be written, checked or sent

    approvedBy: { type: Schema.Types.ObjectId, ref: "User" },
    approvedAt: Date,

    scheduledFor: Date, // when it goes out
    // Set just before the email leaves and removed after. While it is there, nobody else may send this email.
    sending: { jobId: Schema.Types.ObjectId, startedAt: Date },
    sentAt: Date,
    mailId: String, // the Message-ID, so a follow-up lands in the same conversation
    previewUrl: String, // where to read it in a test inbox
    cancelReason: { type: String, enum: CANCEL_REASONS },
    reply: {
      status: { type: String, enum: ["none", ...REPLIES], default: "none" },
      note: String,
      at: Date,
      returnAt: Date, // "not now, ask me again after this day"
    },

    // Anyone with this can opt the person out, so it is only ever shown inside the email itself.
    unsubscribeToken: { type: String, required: true, unique: true },
  },
  { timestamps: true, collection: "outreach" },
);

// Nobody gets the same email twice, also when someone clicks twice.
outreachSchema.index({ roleId: 1, candidateId: 1, step: 1 }, { unique: true });
outreachSchema.index({ updatedAt: -1 });
outreachSchema.index({ candidateId: 1, status: 1 });
outreachSchema.index({ status: 1, sentAt: -1 }); // for the daily limit

export const Outreach = mongoose.model("Outreach", outreachSchema);

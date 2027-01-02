import mongoose from "mongoose";
import { DECISIONS, DISMISS_REASONS } from "./constants.js";

const { Schema } = mongoose;

const score = { type: Number, min: 0, max: 1, default: null };

// One person in one match run: their score, and everything needed to explain it.
const matchSchema = new Schema(
  {
    runId: { type: Schema.Types.ObjectId, ref: "MatchRun", required: true },
    roleId: { type: Schema.Types.ObjectId, ref: "Role", required: true },
    candidateId: { type: Schema.Types.ObjectId, ref: "Candidate", required: true },
    applicationId: { type: Schema.Types.ObjectId, ref: "Application" },
    rank: { type: Number, required: true },
    readByAi: { type: Boolean, default: false },
    yearsNow: Number,
    scores: { must: score, nice: score, exp: score, sem: score, past: score }, // past does not count in the fit; null without an interview
    blockerCheck: {
      status: { type: String, enum: ["resolved", "uncertain", "still_applies"], required: true },
      reason: String,
    },
    fit: { type: Number, min: 0, max: 100, required: true },
    confidence: { type: String, enum: ["high", "medium", "low"], required: true },
    confidenceReasons: [String],
    evidence: [
      {
        _id: false,
        requirementId: String,
        verdict: { type: String, enum: ["met", "adjacent", "listed", "not_evidenced"] },
        quote: String,
        source: { type: String },
        verified: Boolean,
      },
    ],
    decision: { type: String, enum: DECISIONS, default: "new" },
    dismissReason: { type: String, enum: DISMISS_REASONS }, // only for dismissed people
  },
  { timestamps: true },
);

matchSchema.index({ runId: 1, candidateId: 1 }, { unique: true });
matchSchema.index({ runId: 1, rank: 1 });
matchSchema.index({ roleId: 1, createdAt: 1 });

export const Match = mongoose.model("Match", matchSchema);

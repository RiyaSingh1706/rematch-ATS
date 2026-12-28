import mongoose from "mongoose";

const { Schema } = mongoose;

const KEEP_DAYS = 90;

// What AI said about one person for one set of requirements. The same question is never asked twice,
// which saves the free limit and keeps the ranking the same.
const evidenceAnswerSchema = new Schema(
  {
    key: { type: String, required: true, unique: true }, // a fingerprint of the question
    verdicts: [{ _id: false, position: Number, verdict: String, quote: String }],
    createdAt: { type: Date, default: Date.now, expires: KEEP_DAYS * 24 * 60 * 60 },
  },
  { collection: "evidenceAnswers" },
);

export const EvidenceAnswer = mongoose.model("EvidenceAnswer", evidenceAnswerSchema);

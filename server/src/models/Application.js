import mongoose from "mongoose";
import { BLOCKER_TYPES, OUTCOMES, STAGES } from "./constants.js";

const { Schema } = mongoose;

// Why the person was not hired. "confirmed" means a human has checked it.
const blockerSchema = new Schema(
  {
    type: { type: String, enum: BLOCKER_TYPES, required: true },
    detail: { type: String, trim: true, default: "" },
    skill: { type: String, trim: true, lowercase: true },
    source: { type: String, enum: ["human", "ai"], required: true },
    confirmed: { type: Boolean, default: false },
  },
  { _id: false },
);

const applicationSchema = new Schema(
  {
    candidateId: { type: Schema.Types.ObjectId, ref: "Candidate", required: true },
    jobTitle: { type: String, required: true, trim: true },
    jobId: { type: Schema.Types.ObjectId, ref: "Job" },
    appliedAt: { type: Date, required: true },
    closedAt: {
      type: Date,
      validate: {
        validator(value) {
          return !value || !this.appliedAt || value >= this.appliedAt;
        },
        message: "closedAt cannot be before appliedAt",
      },
    },
    stageReached: { type: String, enum: STAGES, required: true },
    outcome: { type: String, enum: OUTCOMES, required: true },
    rating: { type: Number, min: 1, max: 5, default: null },
    notes: { type: String, default: "" },
    blocker: { type: blockerSchema, default: null },
  },
  { timestamps: true },
);

// The same person cannot have the same application twice.
applicationSchema.index({ candidateId: 1, jobTitle: 1, appliedAt: 1 }, { unique: true });
applicationSchema.index({ outcome: 1, stageReached: 1 });
applicationSchema.index({ "blocker.type": 1 });

export const Application = mongoose.model("Application", applicationSchema);
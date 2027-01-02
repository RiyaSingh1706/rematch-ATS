import mongoose from "mongoose";
import { DEFAULT_WEIGHTS } from "../matching/finalFit.js";
import { REQUIREMENT_KINDS, ROLE_STATUSES, WORK_MODES } from "./constants.js";

const { Schema } = mongoose;

const requirementSchema = new Schema(
  {
    // Matches point to a requirement by this id, so it stays the same when the wording changes.
    id: { type: String, required: true },
    label: { type: String, required: true, trim: true },
    canonical: { type: String, trim: true, lowercase: true }, // empty when it is not about one skill
    kind: { type: String, enum: REQUIREMENT_KINDS, required: true },
    weight: { type: Number, min: 1, max: 3, default: 2 },
  },
  { _id: false },
);

// An open position. "Job" in the plan; the collection "jobs" already belongs to the background queue.
const roleSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    department: { type: String, trim: true },
    location: { type: String, trim: true },
    workMode: { type: String, enum: [...WORK_MODES, null], default: null },
    minYears: Number,
    maxYears: Number,
    compMin: Number, // for a full year
    compMax: Number,
    currency: { type: String, trim: true, uppercase: true },
    description: { type: String, default: "" },
    requirements: [requirementSchema],
    embedding: { type: [Number], default: undefined, select: false },
    status: { type: String, enum: ROLE_STATUSES, default: "draft" },
    openedAt: Date,
    // How much each part counts in the score. Together they are 1. Old roles also have "past", which is ignored.
    weights: {
      must: { type: Number, default: DEFAULT_WEIGHTS.must },
      nice: { type: Number, default: DEFAULT_WEIGHTS.nice },
      exp: { type: Number, default: DEFAULT_WEIGHTS.exp },
      sem: { type: Number, default: DEFAULT_WEIGHTS.sem },
    },
  },
  { timestamps: true },
);

roleSchema.index({ status: 1, updatedAt: -1 });

export const Role = mongoose.model("Role", roleSchema);

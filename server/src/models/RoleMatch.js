import mongoose from "mongoose";

const { Schema } = mongoose;

export const CHECK_REASONS = ["asked", "application_closed"];

// The other way around: the open roles that one person fits. Each person has one, and a new check replaces it.
const roleMatchSchema = new Schema(
  {
    candidateId: { type: Schema.Types.ObjectId, ref: "Candidate", required: true, unique: true },
    status: { type: String, enum: ["queued", "running", "done", "failed"], default: "queued" },
    startedBy: { type: String, enum: CHECK_REASONS, required: true },
    rolesChecked: Number,
    items: [
      {
        _id: false,
        roleId: { type: Schema.Types.ObjectId, ref: "Role", required: true },
        fit: Number,
        confidence: { type: String, enum: ["high", "medium", "low"] },
        blockerCheck: { status: String, reason: String },
        missing: [String], // must-haves without proof
      },
    ],
    aiFailed: { type: Boolean, default: false }, // the fits are there, but AI could not check the proof
    error: { code: String, message: String },
    checkedAt: Date,
  },
  { timestamps: true, collection: "roleMatches" },
);

roleMatchSchema.index({ startedBy: 1, checkedAt: -1 });

export const RoleMatch = mongoose.model("RoleMatch", roleMatchSchema);

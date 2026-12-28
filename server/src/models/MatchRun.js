import mongoose from "mongoose";

const { Schema } = mongoose;

export const RUN_STATUSES = ["queued", "running", "done", "failed"];
export const RUN_STEPS = ["searching", "reading", "waiting"];
export const UNFINISHED = ["queued", "running"];

// One search for the best people for a role. Running it again makes a new one, so old results stay.
const matchRunSchema = new Schema(
  {
    roleId: { type: Schema.Types.ObjectId, ref: "Role", required: true },
    status: { type: String, enum: RUN_STATUSES, default: "queued" },
    step: { type: String, enum: [...RUN_STEPS, null], default: null },
    stats: { pool: Number, excluded: Number, scored: Number, readByAi: Number },
    excludedReasons: { type: Map, of: Number, default: {} },
    // The role as it was then. It can change later, and the scores must still make sense.
    requirements: [{ _id: false, id: String, label: String, kind: { type: String }, weight: Number }],
    weights: { must: Number, nice: Number, exp: Number, sem: Number, past: Number },
    aiFailed: { type: Boolean, default: false }, // the ranking is there, but AI could not check the proof
    error: { code: String, message: String },
    startedAt: Date,
    finishedAt: Date,
  },
  { timestamps: true },
);

matchRunSchema.index({ roleId: 1, createdAt: -1 });
// Only one unfinished run for each role, also when someone clicks twice.
matchRunSchema.index(
  { roleId: 1 },
  { name: "one_unfinished_run", unique: true, partialFilterExpression: { status: { $in: UNFINISHED } } },
);

export const MatchRun = mongoose.model("MatchRun", matchRunSchema, "matchRuns");

import mongoose from "mongoose";
import { UNFINISHED } from "./MatchRun.js";

const { Schema } = mongoose;

const evaluationRunSchema = new Schema(
  {
    slot: { type: String, default: "only" }, // the same for every run, for the index below
    round: { type: Number, required: true }, // whose grades it used
    status: { type: String, enum: ["queued", "running", "done", "failed"], default: "queued" },
    isWaiting: { type: Boolean, default: false }, // AI was busy, and we try again soon
    progress: { done: { type: Number, default: 0 }, total: { type: Number, default: 0 } }, // in roles
    report: Schema.Types.Mixed, // made by evaluation/report.js
    isRepeat: { type: Boolean, default: null }, // did it give the same result as the run before?
    notReadByAi: Number,
    error: { code: String, message: String },
    startedAt: Date,
    finishedAt: Date,
  },
  { timestamps: true, collection: "evaluationRuns" },
);

evaluationRunSchema.index({ createdAt: -1 });
// Only one run at a time, also when someone clicks twice.
evaluationRunSchema.index(
  { slot: 1 },
  { name: "one_unfinished_evaluation", unique: true, partialFilterExpression: { status: { $in: UNFINISHED } } },
);

export const EvaluationRun = mongoose.model("EvaluationRun", evaluationRunSchema);

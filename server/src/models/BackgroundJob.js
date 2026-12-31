import mongoose from "mongoose";

const { Schema } = mongoose;

export const JOB_TYPES = [
  "read_resume", "suggest_blocker", "run_match", "write_outreach", "check_outreach", "send_email",
  "match_candidate", "run_evaluation",
];
export const JOB_STATUSES = ["queued", "running", "done", "failed"];

const KEEP_FINISHED_DAYS = 30;

// Slow work waits here until the worker picks it up, so nobody has to wait for a page to load.
const backgroundJobSchema = new Schema(
  {
    type: { type: String, enum: JOB_TYPES, required: true },
    payload: { type: Schema.Types.Mixed, default: {} },
    status: { type: String, enum: JOB_STATUSES, default: "queued" },
    attempts: { type: Number, default: 0 },
    runAfter: { type: Date, default: Date.now },
    lockedAt: Date,
    error: { code: String, message: String },
    result: Schema.Types.Mixed,
    // Saved as soon as it arrives, so a later retry never pays for the same AI call twice.
    aiAnswer: { type: Schema.Types.Mixed, select: false },
    finishedAt: Date,
  },
  { timestamps: true, collection: "jobs", minimize: false },
);

backgroundJobSchema.index({ status: 1, runAfter: 1 });
backgroundJobSchema.index({ type: 1, createdAt: -1 });
backgroundJobSchema.index({ "payload.textHash": 1 });
// MongoDB deletes finished jobs by itself, because they can hold resume text.
backgroundJobSchema.index({ finishedAt: 1 }, { expireAfterSeconds: KEEP_FINISHED_DAYS * 24 * 60 * 60 });

export const BackgroundJob = mongoose.model("BackgroundJob", backgroundJobSchema);

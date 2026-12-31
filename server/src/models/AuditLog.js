import mongoose from "mongoose";

const { Schema } = mongoose;

export const AUDIT_ACTIONS = [
  "email_approved", "email_send_requested", "email_sent", "email_cancelled", "email_restored",
  "reply_recorded", "opted_out", "contact_blocked", "contact_allowed", "blocker_changed",
];

// Who did what, and when. We only ever add to it. It never holds the text of an email.
const auditLogSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User" }, // empty when the candidate or the app did it
    action: { type: String, enum: AUDIT_ACTIONS, required: true },
    entity: { type: String, enum: ["outreach", "candidate", "application"], required: true },
    entityId: { type: Schema.Types.ObjectId, required: true },
    meta: Schema.Types.Mixed,
  },
  { timestamps: true, collection: "auditLogs" },
);

auditLogSchema.index({ entity: 1, entityId: 1, createdAt: -1 });

export const AuditLog = mongoose.model("AuditLog", auditLogSchema);

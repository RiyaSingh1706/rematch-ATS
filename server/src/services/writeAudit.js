import { AuditLog } from "../models/AuditLog.js";

/** Adds one line to the audit log. With a session, it is saved only when the change itself is saved. */
export const writeAudit = (entry, session) => AuditLog.create([entry], { session });

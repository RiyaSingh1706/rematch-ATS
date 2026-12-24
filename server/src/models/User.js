import mongoose from "mongoose";

export const ROLES = ["admin", "recruiter"];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    // Never the password itself, only a scrambled version that cannot be turned back.
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: "recruiter" },
    // Goes up when the password changes, which signs the person out everywhere.
    sessionVersion: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export const User = mongoose.model("User", userSchema);

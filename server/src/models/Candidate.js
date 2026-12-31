import mongoose from "mongoose";
import { CONSENT_STATUSES, PROFILE_STATUSES } from "./constants.js";

const { Schema } = mongoose;

const skillSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    canonical: { type: String, required: true, trim: true, lowercase: true },
    quote: { type: String, default: "" },
  },
  { _id: false },
);

const experienceSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    company: { type: String, required: true, trim: true },
    start: Date,
    end: Date, // empty means this is the current job
    highlights: [String],
  },
  { _id: false },
);

const candidateSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    phone: { type: String, trim: true },
    location: { type: String, trim: true },
    currentTitle: { type: String, trim: true },

    resume: {
      fileName: String,
      rawText: String,
      textHash: String,
      uploadedAt: Date,
      hasOrdersForAi: Boolean, // the text tries to instruct AI tools, so a person should look closely
    },
    profile: {
      summary: String,
      skills: [skillSchema],
      experience: [experienceSchema],
      education: [String],
      totalYears: { type: Number, min: 0, max: 60 },
    },
    profileStatus: { type: String, enum: PROFILE_STATUSES, default: "pending" },

    // Used by the match engine. select: false keeps them out of normal queries.
    embedding: { type: [Number], default: undefined, select: false },
    searchText: { type: String, select: false },

    doNotContact: { type: Boolean, default: false },
    doNotContactReason: { type: String, trim: true },
    consent: {
      status: { type: String, enum: CONSENT_STATUSES, default: "unknown" },
      expiresAt: Date,
    },
    lastContactedAt: Date,
    contactAfter: Date, // they said "not now", and asked us to come back after this day
    tags: [{ type: String, trim: true, lowercase: true }],

    // Kept aside for the evaluation in module 9, so we never tune on these people.
    evaluationReserved: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, json) {
        delete json.embedding;
        delete json.searchText;
        delete json.__v;
        return json;
      },
    },
  },
);

// An embedding belongs to one text. When the text changes, the old one goes and a new one is made later.
candidateSchema.pre("save", function dropOldEmbedding() {
  if (!this.isNew && this.isModified("searchText")) this.embedding = undefined;
});

candidateSchema.index({ name: 1 });
candidateSchema.index({ tags: 1 });
candidateSchema.index({ updatedAt: -1 });

export const Candidate = mongoose.model("Candidate", candidateSchema);

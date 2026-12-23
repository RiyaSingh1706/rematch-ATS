import mongoose from "mongoose";
import { AppError } from "../middleware/errors.js";
import { Application } from "../models/Application.js";
import { Candidate } from "../models/Candidate.js";
import { buildSearchText } from "./candidateText.js";

const SEARCH_FIELDS = ["name", "email", "currentTitle", "location", "profile.skills.name"];

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function buildCandidateMatch({ q, tag }) {
  const conditions = [];
  if (tag) conditions.push({ tags: tag });

  // Every word has to appear somewhere, so "react pune" finds React people in Pune.
  for (const word of q?.split(/\s+/).filter(Boolean) ?? []) {
    const pattern = new RegExp(escapeRegex(word), "i");
    conditions.push({ $or: SEARCH_FIELDS.map((field) => ({ [field]: pattern })) });
  }
  return conditions.length ? { $and: conditions } : {};
}

function buildApplicationMatch({ outcome, stage, blocker }) {
  return {
    ...(outcome && { outcome }),
    ...(stage && { stageReached: stage }),
    ...(blocker && { "blocker.type": blocker }),
  };
}

// Each person comes back with one application: their most recent one that fits
// the filters. A runner-up from two years ago is still found, and the row shows why.
export async function listCandidates(filters) {
  const { page, pageSize } = filters;
  const applicationMatch = buildApplicationMatch(filters);
  const hasApplicationFilter = Object.keys(applicationMatch).length > 0;

  const [result] = await Candidate.aggregate([
    { $match: buildCandidateMatch(filters) },
    {
      $lookup: {
        from: Application.collection.name,
        localField: "_id",
        foreignField: "candidateId",
        pipeline: [
          { $match: applicationMatch },
          { $sort: { appliedAt: -1 } },
          { $limit: 1 },
          { $project: { jobTitle: 1, appliedAt: 1, stageReached: 1, outcome: 1, rating: 1, blocker: 1 } },
        ],
        as: "application",
      },
    },
    { $set: { application: { $ifNull: [{ $first: "$application" }, null] } } },
    ...(hasApplicationFilter ? [{ $match: { application: { $ne: null } } }] : []),
    { $sort: { "application.appliedAt": -1, _id: 1 } },
    {
      $facet: {
        items: [
          { $skip: (page - 1) * pageSize },
          { $limit: pageSize },
          {
            $project: {
              name: 1,
              email: 1,
              location: 1,
              currentTitle: 1,
              totalYears: "$profile.totalYears",
              skills: { $ifNull: ["$profile.skills.name", []] },
              profileStatus: 1,
              doNotContact: 1,
              consent: 1,
              lastContactedAt: 1,
              tags: 1,
              application: 1,
            },
          },
        ],
        count: [{ $count: "total" }],
      },
    },
  ]);

  return { items: result.items, total: result.count[0]?.total ?? 0, page, pageSize };
}

export async function getCandidate(id) {
  const [candidate, applications] = await Promise.all([
    Candidate.findById(id),
    Application.find({ candidateId: id }).sort({ appliedAt: -1 }),
  ]);
  if (!candidate) throw new AppError(404, "CANDIDATE_NOT_FOUND", "This candidate does not exist.");
  return { ...candidate.toJSON(), applications };
}

export async function updateCandidate(id, changes) {
  const candidate = await Candidate.findById(id);
  if (!candidate) throw new AppError(404, "CANDIDATE_NOT_FOUND", "This candidate does not exist.");

  candidate.set(changes);
  if (changes.doNotContact === false) candidate.doNotContactReason = undefined;
  if (candidate.isModified("currentTitle")) candidate.searchText = buildSearchText(candidate);

  await candidate.save();
  return getCandidate(id);
}

export async function updateApplication(id, { blocker, blockerConfirmed, ...changes }) {
  const application = await Application.findById(id);
  if (!application) throw new AppError(404, "APPLICATION_NOT_FOUND", "This application does not exist.");

  application.set(changes);

  if (blocker !== undefined) {
    // A blocker written by a person counts as checked.
    application.blocker = blocker && { ...blocker, source: "human", confirmed: true };
  } else if (blockerConfirmed !== undefined) {
    if (!application.blocker) {
      throw new AppError(409, "NO_BLOCKER", "This application has no blocker to confirm.");
    }
    application.blocker.confirmed = blockerConfirmed;
  }

  await application.save();
  return application;
}

export const isObjectId = (value) => mongoose.isObjectIdOrHexString(value);

import mongoose from "mongoose";
import { AppError } from "../middleware/errors.js";
import { Application } from "../models/Application.js";
import { Candidate } from "../models/Candidate.js";
import { STAGES } from "../models/constants.js";
import { writeAudit } from "./writeAudit.js";
import { buildSearchText } from "./candidateText.js";
import { cancelEmailsOf } from "./cancelEmails.js";
import { healthMatch, REASON_NOT_CHECKED } from "./poolHealth.js";
import { cleanReviewedProfile } from "./reviewedProfile.js";
import { startRoleCheck } from "./roleMatchService.js";

const TEXT_FILTERS = { skill: "profile.skills.name", title: "currentTitle", city: "location" };
const SEARCH_FIELDS = ["name", "email", "currentTitle", "location", "profile.skills.name"];

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const contains = (text) => new RegExp(escapeRegex(text), "i");

// Several "is" filters on the same field mean "any of these".
// Several "contains" filters mean "all of these".
function buildCandidateMatch(filters) {
  const conditions = [];
  if (filters.tag.length) conditions.push({ tags: { $in: filters.tag } });
  if (filters["tag.not"].length) conditions.push({ tags: { $nin: filters["tag.not"] } });

  for (const [filter, path] of Object.entries(TEXT_FILTERS)) {
    for (const text of filters[filter]) conditions.push({ [path]: contains(text) });
    for (const text of filters[`${filter}.not`]) conditions.push({ [path]: { $not: contains(text) } });
  }

  for (const years of filters["years.min"]) conditions.push({ "profile.totalYears": { $gte: years } });
  for (const years of filters["years.max"]) conditions.push({ "profile.totalYears": { $lte: years } });

  for (const problem of filters.health) {
    if (problem !== "reason_not_checked") conditions.push(healthMatch(problem));
  }

  // Every word has to appear somewhere, so "react pune" finds React people in Pune.
  for (const word of filters.q?.split(/\s+/).filter(Boolean) ?? []) {
    conditions.push({ $or: SEARCH_FIELDS.map((field) => ({ [field]: contains(word) })) });
  }
  return conditions.length ? { $and: conditions } : {};
}

// These all have to be true for the same application.
function buildApplicationMatch(filters) {
  const conditions = [];
  if (filters.outcome.length) conditions.push({ outcome: { $in: filters.outcome } });
  if (filters.blocker.length) conditions.push({ "blocker.type": { $in: filters.blocker } });
  if (filters.stage.length) conditions.push({ stageReached: { $in: filters.stage } });
  for (const stage of filters["stage.min"]) {
    conditions.push({ stageReached: { $in: STAGES.slice(STAGES.indexOf(stage)) } });
  }
  for (const rating of filters["rating.min"]) conditions.push({ rating: { $gte: rating } });
  for (const rating of filters["rating.max"]) conditions.push({ rating: { $lte: rating, $ne: null } });
  if (filters.health.includes("reason_not_checked")) conditions.push(REASON_NOT_CHECKED);
  return conditions.length ? { $and: conditions } : null;
}

// "Is not" looks at the whole history: "outcome is not hired" hides anyone we ever hired.
function buildHistoryExclusion(filters) {
  return {
    ...(filters["outcome.not"].length && { "history.outcome": { $nin: filters["outcome.not"] } }),
    ...(filters["blocker.not"].length && { "history.blocker": { $nin: filters["blocker.not"] } }),
  };
}

// Each person comes back with one application: their most recent one that fits
// the filters. A runner-up from two years ago is still found, and the row shows why.
// People in a current process or already hired come last.
export async function listCandidates(filters) {
  const { page, pageSize } = filters;
  const applicationMatch = buildApplicationMatch(filters);

  const [result] = await Candidate.aggregate([
    { $match: buildCandidateMatch(filters) },
    {
      $lookup: {
        from: Application.collection.name,
        localField: "_id",
        foreignField: "candidateId",
        pipeline: [
          { $match: applicationMatch ?? {} },
          { $sort: { appliedAt: -1 } },
          { $limit: 1 },
          { $project: { jobTitle: 1, appliedAt: 1, stageReached: 1, outcome: 1, rating: 1, blocker: 1 } },
        ],
        as: "application",
      },
    },
    {
      $lookup: {
        from: Application.collection.name,
        localField: "_id",
        foreignField: "candidateId",
        pipeline: [{ $project: { outcome: 1, blocker: "$blocker.type" } }],
        as: "history",
      },
    },
    {
      $set: {
        application: { $ifNull: [{ $first: "$application" }, null] },
        // Someone already hired, or in a process now, is not a past candidate.
        engagement: {
          $switch: {
            branches: [
              { case: { $in: ["hired", "$history.outcome"] }, then: "hired" },
              { case: { $in: ["active", "$history.outcome"] }, then: "active" },
            ],
            default: null,
          },
        },
        hasConductFlag: { $in: ["conduct", "$history.blocker"] },
      },
    },
    { $set: { isEngaged: { $ne: ["$engagement", null] } } },
    ...(applicationMatch ? [{ $match: { application: { $ne: null } } }] : []),
    { $match: buildHistoryExclusion(filters) },
    { $sort: { isEngaged: 1, "application.appliedAt": -1, _id: 1 } },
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
              contactAfter: 1,
              tags: 1,
              application: 1,
              engagement: 1,
              hasConductFlag: 1,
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

export async function updateCandidate(id, { profile, ...changes }, user) {
  const candidate = await Candidate.findById(id);
  if (!candidate) throw new AppError(404, "CANDIDATE_NOT_FOUND", "This candidate does not exist.");

  candidate.set(changes);
  if (profile) {
    candidate.profile = cleanReviewedProfile(profile, candidate.resume?.rawText);
    candidate.profileStatus = "reviewed"; // a person has just checked it
  }
  if (changes.doNotContact === false) candidate.doNotContactReason = undefined;
  if (profile || candidate.isModified("currentTitle")) candidate.searchText = buildSearchText(candidate);

  const contactChanged = candidate.isModified("doNotContact");
  const mayNotContact = candidate.doNotContact || candidate.consent?.status === "withdrawn";
  await mongoose.connection.transaction(async (session) => {
    await candidate.save({ session });
    if (mayNotContact) await cancelEmailsOf(id, "do_not_contact", session);
    if (contactChanged) {
      const action = candidate.doNotContact ? "contact_blocked" : "contact_allowed";
      await writeAudit({ userId: user._id, action, entity: "candidate", entityId: id }, session);
    }
  });
  return getCandidate(id);
}

export async function updateApplication(id, { blocker, blockerConfirmed, ...changes }, user) {
  const application = await Application.findById(id);
  if (!application) throw new AppError(404, "APPLICATION_NOT_FOUND", "This application does not exist.");

  const before = application.blocker?.toObject() ?? null;
  const wasActive = application.outcome === "active";
  application.set(changes);
  const isActive = application.outcome === "active";
  const hasJustClosed = wasActive && !isActive;
  if (hasJustClosed) application.closedAt = new Date();
  else if (isActive) application.closedAt = undefined;

  if (blocker !== undefined) {
    // A blocker written by a person counts as checked.
    application.blocker = blocker && { ...blocker, source: "human", confirmed: true };
  } else if (blockerConfirmed !== undefined) {
    if (!application.blocker) {
      throw new AppError(409, "NO_BLOCKER", "This application has no blocker to confirm.");
    }
    application.blocker.confirmed = blockerConfirmed;
  }

  await mongoose.connection.transaction(async (session) => {
    await application.save({ session });
    if (blocker !== undefined || blockerConfirmed !== undefined) {
      const meta = { before, after: application.blocker?.toObject() ?? null };
      await writeAudit({ userId: user._id, action: "blocker_changed", entity: "application", entityId: id, meta }, session);
    }
    // They are free again, so see right away if another open role fits them.
    if (hasJustClosed && application.outcome !== "hired") {
      await startRoleCheck(application.candidateId, "application_closed", session);
    }
  });
  return application;
}

export const isObjectId = (value) => mongoose.isObjectIdOrHexString(value);

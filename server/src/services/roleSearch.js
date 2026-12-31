import { env } from "../config/env.js";
import { TEXT_INDEX, VECTOR_INDEX } from "../config/searchIndexes.js";
import { findExclusion } from "../matching/eligibility.js";
import { fuseRankings } from "../matching/fusion.js";
import { cosineSimilarity } from "../matching/semantic.js";
import { AppError } from "../middleware/errors.js";
import { Application } from "../models/Application.js";
import { Candidate } from "../models/Candidate.js";
import { Role } from "../models/Role.js";
import { embedTexts } from "./aiClient.js";

const KEEP = 60;

/** What we look for: the title and the requirements as the recruiter corrected them. */
export function buildRoleText({ title, requirements }) {
  return [title, ...requirements.map(({ label }) => label)].join("\n");
}

/** Embeds the role once and saves it. Changing the role removes it, so it is made again. */
export async function getRoleEmbedding(role) {
  const saved = await Role.findById(role._id).select("embedding").lean();
  if (saved?.embedding?.length) return saved.embedding;

  const [embedding] = await embedTexts([buildRoleText(role)], "query");
  // If somebody changed the role while we waited, this embedding is already old, so it is not saved.
  await Role.updateOne({ _id: role._id, updatedAt: role.updatedAt }, { $set: { embedding } }, { timestamps: false });
  return embedding;
}

// Splits everyone into people who may take part, and counts of who may not and why.
async function checkEveryone(role, now) {
  const [candidates, applications] = await Promise.all([
    Candidate.find({}, "doNotContact consent lastContactedAt contactAfter").lean(),
    Application.find({}, "candidateId jobId outcome blocker.type").lean(),
  ]);
  const byCandidate = Map.groupBy(applications, ({ candidateId }) => String(candidateId));

  const eligible = new Set();
  const excluded = {};
  for (const candidate of candidates) {
    const id = String(candidate._id);
    const reason = findExclusion({
      candidate,
      applications: byCandidate.get(id) ?? [],
      roleId: role._id,
      cooldownDays: env.COOLDOWN_DAYS,
      now,
    });
    if (reason) excluded[reason] = (excluded[reason] ?? 0) + 1;
    else eligible.add(id);
  }
  return { pool: candidates.length, eligible, excluded };
}

// "exact" compares with everyone instead of guessing where to look. It is fast enough for up to
// about 10,000 people, and the same search always gives the same people.
const searchMeaning = (queryVector, limit) =>
  Candidate.aggregate([
    { $vectorSearch: { index: VECTOR_INDEX, path: "embedding", queryVector, exact: true, limit } },
    { $project: { score: { $meta: "vectorSearchScore" } } },
  ]);

function searchWords(role, limit) {
  const skills = role.requirements.filter(({ canonical }) => canonical);
  const should = [
    { text: { query: buildRoleText(role), path: "searchText" } },
    // Having the skill itself counts more than only sharing words, and important skills count the most.
    ...skills.map(({ canonical, weight }) => ({
      text: { query: canonical, path: "profile.skills.canonical", score: { boost: { value: 1 + weight } } },
    })),
  ];
  return Candidate.aggregate([
    { $search: { index: TEXT_INDEX, compound: { should } } },
    { $limit: limit },
    { $project: { score: { $meta: "searchScore" } } },
  ]);
}

// Best first. With equal scores the id decides, so the order never changes by itself.
const toRanking = (found, eligible) =>
  found
    .map(({ _id, score }) => ({ id: String(_id), score }))
    .filter(({ id }) => eligible.has(id))
    .sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : 1))
    .slice(0, KEEP)
    .map(({ id }) => id);

async function pickBest(role, queryVector, { pool, eligible }) {
  if (eligible.size <= KEEP) return [...eligible];

  // The search does not know who is left out. Asking for that many more still leaves enough people.
  const limit = KEEP + pool - eligible.size;
  const [byMeaning, byWords] = await Promise.all([searchMeaning(queryVector, limit), searchWords(role, limit)]);
  // Atlas gives an empty answer, and no error, when an index is missing or not built yet.
  if (!byMeaning.length || !byWords.length) {
    throw new AppError(503, "SEARCH_NOT_READY", "The search is not ready. Check the embeddings and the search indexes.");
  }
  return fuseRankings([toRanking(byMeaning, eligible), toRanking(byWords, eligible)], KEEP).map(({ id }) => id);
}

/**
 * Only for the evaluation: which of these people does the search step find for a role?
 * They always pass the gate here, because we test the search and not who may be contacted today.
 */
export async function findInSearch(role, queryVector, candidateIds) {
  const everyone = await checkEveryone(role, new Date());
  for (const id of candidateIds) everyone.eligible.add(id);
  const found = new Set(await pickBest(role, queryVector, everyone));
  return candidateIds.filter((id) => found.has(id));
}

/**
 * Finds the people worth scoring for a role: first the gate, then two searches merged into one list.
 * "similarity" says how close each person's profile is to the role, or null without an embedding.
 */
export async function findPeopleForRole(role, now = new Date()) {
  const everyone = await checkEveryone(role, now);
  const queryVector = await getRoleEmbedding(role);
  const ids = await pickBest(role, queryVector, everyone);

  const [candidates, applications] = await Promise.all([
    Candidate.find({ _id: { $in: ids } }).select("+embedding").lean(),
    Application.find({ candidateId: { $in: ids } }).lean(),
  ]);
  const byCandidate = Map.groupBy(applications, ({ candidateId }) => String(candidateId));

  return {
    pool: everyone.pool,
    excluded: everyone.excluded,
    people: candidates.map(({ embedding, ...candidate }) => ({
      candidate,
      applications: byCandidate.get(String(candidate._id)) ?? [],
      similarity: embedding?.length ? cosineSimilarity(queryVector, embedding) : null,
    })),
  };
}

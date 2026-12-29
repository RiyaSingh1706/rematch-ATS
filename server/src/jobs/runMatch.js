import { rankPeople } from "../matching/rankPeople.js";
import { scoreCandidate } from "../matching/scoreCandidate.js";
import { semanticScore } from "../matching/semantic.js";
import { AppError } from "../middleware/errors.js";
import { Match } from "../models/Match.js";
import { MatchRun } from "../models/MatchRun.js";
import { Role } from "../models/Role.js";
import { AiError } from "../services/aiClient.js";
import { readEvidence } from "../services/evidenceService.js";
import { findPeopleForRole } from "../services/roleSearch.js";
import { willRetry } from "./retries.js";

const READ_BY_AI = 15; // three AI calls with 5 people each

const updateRun = (runId, changes) => MatchRun.updateOne({ _id: runId }, changes);

function scorePerson({ candidate, applications, similarity }, role, evidence) {
  return {
    candidateId: String(candidate._id),
    readByAi: Boolean(evidence),
    ...scoreCandidate({ candidate, applications, role, sem: semanticScore(similarity), evidence }),
  };
}

// What the recruiter decided in earlier runs, so running a match again does not lose the shortlist.
async function findEarlierDecisions({ _id, roleId }) {
  const earlier = await Match.find({ roleId, runId: { $ne: _id } }, "candidateId decision dismissReason")
    .sort({ createdAt: 1 })
    .lean();
  // Going from old to new, so the latest decision about a person is the one that stays.
  return new Map(
    earlier.map(({ candidateId, decision, dismissReason }) => [
      String(candidateId),
      { decision, ...(dismissReason && { dismissReason }) },
    ]),
  );
}

// The unique key is the run and the person, so trying again replaces a result and never adds a second one.
// A decision is only filled in for a new result, so a choice made while AI is still reading stays.
async function saveMatches(run, scored) {
  const ranked = rankPeople(scored);
  const decisions = await findEarlierDecisions(run);
  await Match.deleteMany({ runId: run._id, candidateId: { $nin: ranked.map(({ candidateId }) => candidateId) } });
  await Match.bulkWrite(
    ranked.map(({ candidateId, ...result }) => ({
      updateOne: {
        filter: { runId: run._id, candidateId },
        update: {
          $set: { roleId: run.roleId, ...result },
          $setOnInsert: decisions.get(candidateId) ?? { decision: "new" },
        },
        upsert: true,
      },
    })),
  );
}

// Without AI the first scores stay, and we say clearly that nobody checked the proof.
const withoutProof = (person) => ({
  ...person,
  confidence: "low",
  confidenceReasons: ["AI could not check the proof this time.", ...person.confidenceReasons],
});

/** Finds, scores and saves the best people for a role. The first ranking is there before AI starts reading. */
export async function runMatch(job) {
  const run = await MatchRun.findById(job.payload.runId).lean();
  const role = run && (await Role.findById(run.roleId).lean());
  if (!role) throw new AppError(404, "ROLE_NOT_FOUND", "This role does not exist any more.");
  if (role.status !== "open") throw new AppError(409, "NOT_OPEN", "This role is not open any more.");

  const { requirements, weights } = role;
  await updateRun(run._id, {
    $set: { status: "running", step: "searching", startedAt: new Date(), requirements, weights },
    $unset: { error: 1 },
  });

  const { pool, excluded, people } = await findPeopleForRole(role);
  const firstLook = rankPeople(people.map((person) => scorePerson(person, role)));
  await saveMatches(run, firstLook);
  const stats = {
    pool,
    excluded: Object.values(excluded).reduce((sum, count) => sum + count, 0),
    scored: people.length,
    readByAi: 0,
  };
  await updateRun(run._id, { step: "reading", stats, excludedReasons: excluded });

  const best = new Set(firstLook.slice(0, READ_BY_AI).map(({ candidateId }) => candidateId));
  const toRead = people.filter(({ candidate }) => best.has(String(candidate._id)));
  let evidence = new Map();
  let aiFailed = false;
  try {
    ({ evidence } = await readEvidence(role, toRead.map(({ candidate }) => candidate)));
  } catch (err) {
    // A busy AI is tried again later. When that does not help, a ranking without proof beats no ranking.
    if (!(err instanceof AiError) || willRetry(err, job.attempts)) throw err;
    aiFailed = true;
  }

  const final = people.map((person) => scorePerson(person, role, evidence.get(String(person.candidate._id))));
  await saveMatches(run, aiFailed ? final.map(withoutProof) : final);
  await updateRun(run._id, {
    status: "done",
    step: null,
    stats: { ...stats, readByAi: evidence.size },
    aiFailed,
    finishedAt: new Date(),
  });
  return { runId: run._id, scored: people.length };
}

/** Tells the screen what went wrong, and if we will try again. */
export async function noteMatchProblem(job, error, isTryingAgain) {
  await updateRun(
    job.payload.runId,
    isTryingAgain ? { step: "waiting", error } : { status: "failed", step: null, error, finishedAt: new Date() },
  );
}

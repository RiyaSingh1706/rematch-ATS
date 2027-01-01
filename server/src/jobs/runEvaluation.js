import { isIdentityIgnored } from "../evaluation/identityCheck.js";
import { scoreKeywords } from "../evaluation/keywordSearch.js";
import { rankWithEveryMethod } from "../evaluation/methods.js";
import { isRelevant } from "../evaluation/metrics.js";
import { getEvaluationPeople, getSeedPool } from "../evaluation/people.js";
import { buildReport } from "../evaluation/report.js";
import { EVALUATION_ROLES } from "../evaluation/roles.js";
import { cosineSimilarity, semanticScore } from "../matching/semantic.js";
import { AppError } from "../middleware/errors.js";
import { Candidate } from "../models/Candidate.js";
import { EvaluationRun } from "../models/EvaluationRun.js";
import { getEvaluationEmbeddings, getGrades } from "../services/evaluationService.js";
import { readEvidence } from "../services/evidenceService.js";
import { buildRoleText, findInSearch } from "../services/roleSearch.js";

const updateRun = (runId, changes) => EvaluationRun.updateOne({ _id: runId }, changes);

// Good people that the search step does not even pass on to the scoring. This one uses the real pool,
// so it can change when people are added. Null when the evaluation people are not in the database.
async function findLost(role, queryVector, ids, grades) {
  if ((await Candidate.countDocuments({ _id: { $in: ids } })) < ids.length) return null;
  const found = new Set(await findInSearch(role, queryVector, ids));
  return ids.filter((id) => isRelevant(grades, id) && !found.has(id));
}

/**
 * Ranks the 30 reserved people for 5 roles with every method, and compares the result with the grades.
 * AI reads all 30 here and not only the best 15, so every method gets the same information.
 * Its answers are saved, so a second run is quick and gives the same result.
 */
export async function runEvaluation(job) {
  const { runId } = job.payload;
  const run = await EvaluationRun.findById(runId, "round").lean();
  if (!run) throw new AppError(404, "RUN_NOT_FOUND", "This run does not exist any more.");
  await updateRun(runId, { $set: { status: "running", isWaiting: false, startedAt: new Date() }, $unset: { error: 1 } });

  const people = getEvaluationPeople();
  const ids = people.map(({ candidate }) => candidate._id);
  const documents = getSeedPool().map(({ candidate }) => ({ id: candidate._id, text: candidate.searchText }));
  const personVectors = await getEvaluationEmbeddings(people.map(({ candidate }) => candidate.searchText), "document");
  const roleVectors = await getEvaluationEmbeddings(EVALUATION_ROLES.map(buildRoleText), "query");

  const ranked = [];
  let notReadByAi = 0;
  for (const [i, role] of EVALUATION_ROLES.entries()) {
    const grades = await getGrades(role.key, run.round);
    const similarity = new Map(ids.map((id, n) => [id, cosineSimilarity(roleVectors[i], personVectors[n])]));
    const keywords = scoreKeywords(buildRoleText(role), documents);
    const { evidence } = await readEvidence(role, people.map(({ candidate }) => candidate));
    notReadByAi += people.length - evidence.size;

    ranked.push({
      role,
      grades,
      ...rankWithEveryMethod({ role, people, similarity, keywords, evidence }),
      lost: await findLost(role, roleVectors[i], ids, grades),
      identityChanges: people.filter((person) => {
        const id = person.candidate._id;
        return !isIdentityIgnored(person, { role, evidence: evidence.get(id), sem: semanticScore(similarity.get(id)) });
      }).length,
    });
    await updateRun(runId, { "progress.done": i + 1 });
  }

  const report = buildReport(ranked, people);
  const before = await EvaluationRun.findOne({ round: run.round, status: "done" }, "report.fingerprint").sort({ createdAt: -1 }).lean();
  await updateRun(runId, {
    status: "done",
    report,
    notReadByAi,
    isRepeat: before ? before.report.fingerprint === report.fingerprint : null,
    finishedAt: new Date(),
  });
  return { runId };
}

/** Tells the screen what went wrong, and if we will try again. */
export async function noteEvaluationProblem(job, error, isTryingAgain) {
  await updateRun(
    job.payload.runId,
    isTryingAgain ? { isWaiting: true, error } : { status: "failed", isWaiting: false, error, finishedAt: new Date() },
  );
}

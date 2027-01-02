import { isIdentityIgnored } from "../evaluation/identityCheck.js";
import { scoreKeywords } from "../evaluation/keywordSearch.js";
import { rankWithEveryMethod } from "../evaluation/methods.js";
import { getEvaluationPeople, getPeopleFor, getSearchTexts } from "../evaluation/people.js";
import { buildReport } from "../evaluation/report.js";
import { EVALUATION_ROLES } from "../evaluation/roles.js";
import { cosineSimilarity, semanticScore } from "../matching/semantic.js";
import { AppError } from "../middleware/errors.js";
import { EvaluationRun } from "../models/EvaluationRun.js";
import { getEvaluationEmbeddings, getGrades } from "../services/evaluationService.js";
import { readEvidence } from "../services/evidenceService.js";
import { buildRoleText } from "../services/roleSearch.js";

const updateRun = (runId, changes) => EvaluationRun.updateOne({ _id: runId }, changes);

/**
 * Ranks the 20 people of each role with every method, and compares the result with the grades.
 * AI reads all 20 here and not only the best 15, so no place in the list depends on the search step.
 * Its answers are saved, so a second run is quick and gives the same result.
 */
export async function runEvaluation(job) {
  const { runId } = job.payload;
  const run = await EvaluationRun.findById(runId, "round").lean();
  if (!run) throw new AppError(404, "RUN_NOT_FOUND", "This run does not exist any more.");
  await updateRun(runId, { $set: { status: "running", isWaiting: false, startedAt: new Date() }, $unset: { error: 1 } });

  const texts = getSearchTexts();
  const everyone = getEvaluationPeople().map(({ candidate }) => candidate);
  const personVectors = await getEvaluationEmbeddings(everyone.map(({ searchText }) => searchText), "document");
  const vectorOf = new Map(everyone.map(({ _id }, i) => [_id, personVectors[i]]));
  const roleVectors = await getEvaluationEmbeddings(EVALUATION_ROLES.map(buildRoleText), "query");

  const ranked = [];
  let notReadByAi = 0;
  for (const [i, role] of EVALUATION_ROLES.entries()) {
    const people = getPeopleFor(role.key);
    const grades = await getGrades(role.key, run.round);
    const similarity = new Map(people.map(({ candidate: { _id } }) => [_id, cosineSimilarity(roleVectors[i], vectorOf.get(_id))]));
    const keywords = scoreKeywords(buildRoleText(role), texts);
    const { evidence } = await readEvidence(role, people.map(({ candidate }) => candidate));
    notReadByAi += people.length - evidence.size;

    ranked.push({
      role,
      people,
      grades,
      ...rankWithEveryMethod({ role, people, similarity, keywords, evidence }),
      identityChanges: people.filter((person) => {
        const id = person.candidate._id;
        return !isIdentityIgnored(person, { role, evidence: evidence.get(id), sem: semanticScore(similarity.get(id)) });
      }).length,
    });
    await updateRun(runId, { "progress.done": i + 1 });
  }

  const report = buildReport(ranked);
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

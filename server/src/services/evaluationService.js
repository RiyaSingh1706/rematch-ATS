import { getPeopleFor, listPeopleToGrade } from "../evaluation/people.js";
import { CURRENT_ROUND, EARLIER_ROUNDS } from "../evaluation/rounds.js";
import { EVALUATION_ROLES, findEvaluationRole } from "../evaluation/roles.js";
import { AppError } from "../middleware/errors.js";
import { BackgroundJob } from "../models/BackgroundJob.js";
import { EvaluationEmbedding } from "../models/EvaluationEmbedding.js";
import { EvaluationGrade } from "../models/EvaluationGrade.js";
import { EvaluationRun } from "../models/EvaluationRun.js";
import { UNFINISHED } from "../models/MatchRun.js";
import { embedTexts } from "./aiClient.js";
import { hashText } from "./candidateText.js";

const DUPLICATE = 11000;
const BATCH_SIZE = 20;
const PEOPLE_BEFORE = 30; // for each role, in rounds 1 and 2

function findRole(key) {
  const role = findEvaluationRole(key);
  if (!role) throw new AppError(404, "ROLE_NOT_FOUND", "This role is not part of the evaluation.");
  return role;
}

// Nobody may change a grade after seeing its result, so from the first run of a round on they stay.
const isLocked = async () => Boolean(await EvaluationRun.exists({ round: CURRENT_ROUND, status: { $in: [...UNFINISHED, "done"] } }));

/** The grades of one role in one round, as a Map from candidate id to grade. */
export async function getGrades(roleKey, round = CURRENT_ROUND) {
  const grades = await EvaluationGrade.find({ round, roleKey }, "candidateId grade").lean();
  return new Map(grades.map(({ candidateId, grade }) => [String(candidateId), grade]));
}

/** How far the grading of a round is. */
export async function getGradingProgress(round = CURRENT_ROUND) {
  const counts = await EvaluationGrade.aggregate([{ $match: { round } }, { $group: { _id: "$roleKey", count: { $sum: 1 } } }]);
  const graded = new Map(counts.map(({ _id, count }) => [_id, count]));
  const roles = EVALUATION_ROLES.map(({ key, title }) => ({
    key,
    title,
    graded: graded.get(key) ?? 0,
    total: round === CURRENT_ROUND ? getPeopleFor(key).length : PEOPLE_BEFORE,
  }));
  return {
    round,
    roles,
    graded: roles.reduce((sum, role) => sum + role.graded, 0),
    total: roles.reduce((sum, { total }) => sum + total, 0),
    isLocked: await isLocked(),
  };
}

/** One role and the people to grade for it. It never says anything about a score. */
export async function getPeopleToGrade(roleKey) {
  const { _id, ...role } = findRole(roleKey);
  const grades = await getGrades(roleKey);
  return {
    round: CURRENT_ROUND,
    role,
    items: listPeopleToGrade(roleKey).map((person) => ({ ...person, grade: grades.get(person.candidateId) ?? null })),
    isLocked: await isLocked(),
  };
}

export async function saveGrade(roleKey, candidateId, grade) {
  findRole(roleKey);
  if (!getPeopleFor(roleKey).some(({ candidate }) => candidate._id === candidateId)) {
    throw new AppError(404, "CANDIDATE_NOT_FOUND", "This person is not graded for this role.");
  }
  if (await isLocked()) {
    throw new AppError(409, "GRADES_LOCKED", "The results have been shown, so the grades can not change any more.");
  }
  await EvaluationGrade.updateOne({ round: CURRENT_ROUND, roleKey, candidateId }, { grade }, { upsert: true });
  return { roleKey, candidateId, grade };
}

/** Starts the comparison. It refuses while a grade is missing, so nobody can grade after seeing results. */
export async function startEvaluation() {
  const { graded, total } = await getGradingProgress();
  if (graded < total) {
    throw new AppError(409, "GRADES_MISSING", `Grade everyone first. ${total - graded} grades are missing.`);
  }
  let run;
  try {
    run = await EvaluationRun.create({ round: CURRENT_ROUND, progress: { done: 0, total: EVALUATION_ROLES.length } });
  } catch (err) {
    if (err.code !== DUPLICATE) throw err;
    return EvaluationRun.findOne({ status: { $in: UNFINISHED } }).lean();
  }
  try {
    await BackgroundJob.create({ type: "run_evaluation", payload: { runId: run._id } });
  } catch (err) {
    await run.deleteOne(); // without its job it would wait forever
    throw err;
  }
  return run;
}

const findFinished = (round) => EvaluationRun.findOne({ round, status: "done" }).sort({ createdAt: -1 }).lean();

/**
 * The newest run of this round, and the newest one with results. They differ while a new run is busy or after
 * it failed. "earlier" has the averages of rounds 1 and 2. It only comes together with results of this round,
 * so nobody grades with old results in mind.
 */
export async function getLatestEvaluation() {
  const [run, finished, ...before] = await Promise.all([
    EvaluationRun.findOne({ round: CURRENT_ROUND }, "-report").sort({ createdAt: -1 }).lean(),
    findFinished(CURRENT_ROUND),
    ...EARLIER_ROUNDS.map(findFinished),
  ]);
  const earlier = before.filter(Boolean).map(({ round, report }) => ({
    round,
    ndcg10: Object.fromEntries(report.methods.map(({ key, ndcg10 }) => [key, ndcg10])),
  }));
  return { run, finished, earlier: finished ? earlier : [] };
}

/** Embeds each text once and keeps it. Returns the embeddings in the same order as the texts. */
export async function getEvaluationEmbeddings(texts, mode) {
  const keys = texts.map((text) => hashText(JSON.stringify([mode, text])));
  const saved = await EvaluationEmbedding.find({ key: { $in: keys } }).lean();
  const byKey = new Map(saved.map(({ key, embedding }) => [key, embedding]));

  const missing = keys.flatMap((key, i) => (byKey.has(key) ? [] : [{ key, text: texts[i] }]));
  for (let i = 0; i < missing.length; i += BATCH_SIZE) {
    const batch = missing.slice(i, i + BATCH_SIZE);
    const embeddings = await embedTexts(batch.map(({ text }) => text), mode);
    await EvaluationEmbedding.bulkWrite(
      batch.map(({ key }, n) => ({
        updateOne: { filter: { key }, update: { $setOnInsert: { embedding: embeddings[n] } }, upsert: true },
      })),
    );
    batch.forEach(({ key }, n) => byKey.set(key, embeddings[n]));
  }
  return keys.map((key) => byKey.get(key));
}

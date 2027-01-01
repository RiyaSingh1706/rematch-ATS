import { FIRST_ROUND } from "../evaluation/rounds.js";
import { EvaluationGrade } from "../models/EvaluationGrade.js";
import { EvaluationRun } from "../models/EvaluationRun.js";

const OLD_INDEX = "roleKey_1_candidateId_1"; // one grade for each person and role, without rounds
const NOT_THERE = [26, 27]; // no such collection, no such index

/** Grades and runs from before there were rounds belong to round 1. Safe to call again and again. */
export async function addRoundToOldGrades() {
  const old = { round: { $exists: false } };
  await EvaluationGrade.updateMany(old, { $set: { round: FIRST_ROUND } }, { timestamps: false });
  await EvaluationRun.updateMany(old, { $set: { round: FIRST_ROUND } }, { timestamps: false });
  try {
    await EvaluationGrade.collection.dropIndex(OLD_INDEX);
  } catch (err) {
    if (!NOT_THERE.includes(err.code)) throw err;
  }
}

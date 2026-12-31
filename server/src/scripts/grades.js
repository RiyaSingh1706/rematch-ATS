// Keeps your grades in the repository, so anyone can repeat the evaluation.
//   npm run grades -- save    writes them from the database to a file
//   npm run grades -- load    puts them from the file into an empty database
import { readFile, writeFile } from "node:fs/promises";
import mongoose from "mongoose";
import { connectDatabase } from "../config/db.js";
import { EVALUATION_ROLES } from "../evaluation/roles.js";
import { EvaluationGrade } from "../models/EvaluationGrade.js";
import { getGrades, getGradingProgress } from "../services/evaluationService.js";

const FILE = new URL("../evaluation/grades.json", import.meta.url);

async function save() {
  const { graded, total } = await getGradingProgress();
  if (graded < total) throw new Error(`Grade everyone first. ${total - graded} grades are missing.`);
  const grades = {};
  for (const { key } of EVALUATION_ROLES) grades[key] = Object.fromEntries([...(await getGrades(key))].sort());
  await writeFile(FILE, `${JSON.stringify(grades, null, 2)}\n`);
  console.log(`Saved ${graded} grades in server/src/evaluation/grades.json`);
}

async function load() {
  if (await EvaluationGrade.exists({})) throw new Error("This database already has grades, so nothing was changed.");
  const grades = JSON.parse(await readFile(FILE, "utf8"));
  const items = Object.entries(grades).flatMap(([roleKey, people]) =>
    Object.entries(people).map(([candidateId, grade]) => ({ roleKey, candidateId, grade })),
  );
  await EvaluationGrade.insertMany(items);
  console.log(`Loaded ${items.length} grades`);
}

try {
  const action = { save, load }[process.argv[2]];
  if (!action) throw new Error("Use: npm run grades -- save, or: npm run grades -- load");
  await connectDatabase();
  await action();
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}

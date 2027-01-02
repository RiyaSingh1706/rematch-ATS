// Keeps your grades in the repository, so anyone can repeat the evaluation.
//   npm run grades -- save    writes them from the database to a file
//   npm run grades -- load    puts them from the file into an empty database
import { readFile, writeFile } from "node:fs/promises";
import mongoose from "mongoose";
import { connectDatabase } from "../config/db.js";
import { EVALUATION_ROLES } from "../evaluation/roles.js";
import { CURRENT_ROUND, EARLIER_ROUNDS, FIRST_ROUND } from "../evaluation/rounds.js";
import { EvaluationGrade } from "../models/EvaluationGrade.js";
import { addRoundToOldGrades } from "../services/evaluationRounds.js";
import { getGrades, getGradingProgress } from "../services/evaluationService.js";

const ROUNDS = [...EARLIER_ROUNDS, CURRENT_ROUND];
const FILE = new URL("../evaluation/grades.json", import.meta.url);

async function save() {
  const saved = {};
  for (const round of ROUNDS) {
    const { graded, total } = await getGradingProgress(round);
    if (graded < total) {
      console.log(`Round ${round}: ${graded} of ${total} graded, so it is not saved yet.`);
      continue;
    }
    saved[round] = {};
    for (const { key } of EVALUATION_ROLES) saved[round][key] = Object.fromEntries([...(await getGrades(key, round))].sort());
    console.log(`Round ${round}: ${graded} grades`);
  }
  if (!Object.keys(saved).length) throw new Error("No round is complete, so nothing was saved.");
  await writeFile(FILE, `${JSON.stringify(saved, null, 2)}\n`);
  console.log("Saved in server/src/evaluation/grades.json");
}

async function load() {
  if (await EvaluationGrade.exists({})) throw new Error("This database already has grades, so nothing was changed.");
  const saved = JSON.parse(await readFile(FILE, "utf8"));
  // A file from before there were rounds has the roles at the top.
  const rounds = saved[FIRST_ROUND] ? saved : { [FIRST_ROUND]: saved };
  const items = Object.entries(rounds).flatMap(([round, roles]) =>
    Object.entries(roles).flatMap(([roleKey, people]) =>
      Object.entries(people).map(([candidateId, grade]) => ({ round: Number(round), roleKey, candidateId, grade })),
    ),
  );
  await EvaluationGrade.insertMany(items);
  console.log(`Loaded ${items.length} grades`);
}

try {
  const action = { save, load }[process.argv[2]];
  if (!action) throw new Error("Use: npm run grades -- save, or: npm run grades -- load");
  await connectDatabase();
  await addRoundToOldGrades();
  await action();
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}

import mongoose from "mongoose";
import { connectDatabase } from "../config/db.js";
import { Application } from "../models/Application.js";
import { Candidate } from "../models/Candidate.js";
import { buildCandidates } from "./buildCandidates.js";

function countBy(list, getKey) {
  const counts = {};
  for (const item of list) {
    const key = getKey(item);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

try {
  await connectDatabase();
  await Promise.all([Candidate.init(), Application.init()]);

  const people = buildCandidates();
  const candidates = people.map((person) => person.candidate);
  const applications = people.flatMap((person) => person.applications);
  const candidateIds = candidates.map((candidate) => candidate._id);

  // Only the seeded people are reset. Anyone you add yourself is left alone.
  await Application.deleteMany({ candidateId: { $in: candidateIds } });
  await Candidate.deleteMany({ _id: { $in: candidateIds } });
  await Candidate.insertMany(candidates);
  await Application.insertMany(applications);

  console.log(`Seeded ${candidates.length} candidates and ${applications.length} applications`);
  console.log(`Reserved for evaluation: ${candidates.filter((c) => c.evaluationReserved).length}`);
  console.log("Groups:");
  console.table(countBy(people, (person) => person.group));
  console.log("Blockers:");
  console.table(countBy(applications, (application) => application.blocker?.type ?? "none"));
  console.log(`Total in database: ${await Candidate.countDocuments()} candidates`);
} catch (err) {
  console.error(`Seeding failed: ${err.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}

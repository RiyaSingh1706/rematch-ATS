import { setTimeout as sleep } from "node:timers/promises";
import mongoose from "mongoose";
import { connectDatabase } from "../config/db.js";
import { CANDIDATE_INDEXES } from "../config/searchIndexes.js";
import { Candidate } from "../models/Candidate.js";

const CHECK_EVERY_MS = 5_000;
const GIVE_UP_AFTER_MS = 5 * 60_000;

try {
  await connectDatabase();
  await Candidate.createCollection();

  const existing = (await Candidate.listSearchIndexes()).map((index) => index.name);
  for (const index of CANDIDATE_INDEXES) {
    if (existing.includes(index.name)) {
      console.log(`${index.name}: already there`);
    } else {
      await Candidate.createSearchIndex(index);
      console.log(`${index.name}: created`);
    }
  }

  // Atlas builds them in the background, which takes a minute or two.
  const names = CANDIDATE_INDEXES.map((index) => index.name);
  const giveUpAt = Date.now() + GIVE_UP_AFTER_MS;
  for (;;) {
    const indexes = (await Candidate.listSearchIndexes()).filter((index) => names.includes(index.name));
    if (indexes.length === names.length && indexes.every((index) => index.queryable)) break;
    if (indexes.some((index) => index.status === "FAILED")) throw new Error("Atlas could not build an index.");
    if (Date.now() > giveUpAt) throw new Error("Atlas is still building. Run this again in a few minutes.");
    console.log("Waiting for Atlas to finish building");
    await sleep(CHECK_EVERY_MS);
  }
  console.log("Both search indexes are ready");
} catch (err) {
  console.error(`Not finished: ${err.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}

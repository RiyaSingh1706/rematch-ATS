// Shows the ranking for a published role, without saving it: npm run try-match -- "frontend"
import { setTimeout as sleep } from "node:timers/promises";
import mongoose from "mongoose";
import { connectDatabase } from "../config/db.js";
import { EXCLUDED_REASONS } from "../matching/eligibility.js";
import { scoreCandidate } from "../matching/scoreCandidate.js";
import { semanticScore } from "../matching/semantic.js";
import { Role } from "../models/Role.js";
import { readEvidence } from "../services/evidenceService.js";
import { findPeopleForRole } from "../services/roleSearch.js";

const MAX_TRIES = 5;
const WAIT_SECONDS = 30;
const READ_BY_AI = 15;
const SHOW = 10;
const wanted = process.argv.slice(2).join(" ").trim().toLowerCase();

const byFit = (a, b) => b.fit - a.fit || (String(a.candidate._id) < String(b.candidate._id) ? -1 : 1);

// Gemini is sometimes too busy. Finished answers are saved, so each try only asks for the rest.
async function readWithPatience(role, candidates) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await readEvidence(role, candidates);
    } catch (err) {
      if (!err.canRetry || attempt === MAX_TRIES) throw err;
      console.log(`${err.message} Waiting ${WAIT_SECONDS} seconds, then try ${attempt + 1} of ${MAX_TRIES}.`);
      await sleep(WAIT_SECONDS * 1000);
    }
  }
}

try {
  await connectDatabase();
  const roles = await Role.find({ status: "open" }).sort({ openedAt: -1 });
  const role = roles.find(({ title }) => title.toLowerCase().includes(wanted));
  if (!role) {
    const titles = roles.map(({ title }) => title).join(", ") || "none yet";
    throw new Error(`No published role has "${wanted}" in its title. Published roles: ${titles}`);
  }

  const { pool, excluded, people } = await findPeopleForRole(role);
  const score = ({ candidate, applications, similarity }, evidence) => ({
    candidate,
    ...scoreCandidate({ candidate, applications, role, sem: semanticScore(similarity), evidence }),
  });
  const firstLook = people.map((person) => ({ person, ...score(person) })).sort(byFit);

  const best = firstLook.slice(0, READ_BY_AI);
  console.log(`${role.title}: ${pool} people in the pool, ${people.length} scored. AI reads the best ${best.length} now.`);
  const { evidence, aiCalls } = await readWithPatience(role, best.map(({ candidate }) => candidate));
  const ranked = best
    .map(({ person, candidate, fit }) => ({ before: fit, ...score(person, evidence.get(String(candidate._id))) }))
    .sort(byFit);

  console.log(`AI calls: ${aiCalls}. The best ${SHOW}:`);
  console.table(
    ranked.slice(0, SHOW).map(({ candidate, before, fit, confidence, blockerCheck, scores }) => ({
      name: candidate.name,
      title: candidate.currentTitle,
      "before AI": before,
      fit,
      confidence,
      "old reason": blockerCheck.status,
      must: scores.must.toFixed(2),
      nice: scores.nice.toFixed(2),
      exp: scores.exp.toFixed(2),
      sem: scores.sem.toFixed(2),
      past: scores.past?.toFixed(2) ?? "none",
    })),
  );

  if (ranked.length) {
    const labels = new Map(role.requirements.map(({ id, label }) => [id, label]));
    console.log(`The proof for ${ranked[0].candidate.name}:`);
    console.table(
      ranked[0].evidence.map(({ requirementId, verdict, quote }) => ({
        requirement: labels.get(requirementId),
        verdict,
        quote: quote.slice(0, 80),
      })),
    );
  }
  console.log("Left out:");
  console.table(Object.entries(excluded).map(([reason, count]) => ({ reason: EXCLUDED_REASONS[reason], count })));
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}

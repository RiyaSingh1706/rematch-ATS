// Shows the first ranking for a published role: npm run try-match -- "frontend"
import mongoose from "mongoose";
import { connectDatabase } from "../config/db.js";
import { EXCLUDED_REASONS } from "../matching/eligibility.js";
import { scoreCandidate } from "../matching/scoreCandidate.js";
import { semanticScore } from "../matching/semantic.js";
import { Role } from "../models/Role.js";
import { findPeopleForRole } from "../services/roleSearch.js";

const SHOW = 10;
const wanted = process.argv.slice(2).join(" ").trim().toLowerCase();

try {
  await connectDatabase();
  const roles = await Role.find({ status: "open" }).sort({ openedAt: -1 });
  const role = roles.find(({ title }) => title.toLowerCase().includes(wanted));
  if (!role) {
    const titles = roles.map(({ title }) => title).join(", ") || "none yet";
    throw new Error(`No published role has "${wanted}" in its title. Published roles: ${titles}`);
  }

  const { pool, excluded, people } = await findPeopleForRole(role);
  const ranked = people
    .map(({ candidate, applications, similarity }) => ({
      candidate,
      ...scoreCandidate({ candidate, applications, role, sem: semanticScore(similarity) }),
    }))
    .sort((a, b) => b.fit - a.fit || (String(a.candidate._id) < String(b.candidate._id) ? -1 : 1));

  console.log(`${role.title}: ${pool} people in the pool, ${ranked.length} scored. The best ${SHOW}:`);
  console.table(
    ranked.slice(0, SHOW).map(({ candidate, fit, confidence, blockerCheck, scores }) => ({
      name: candidate.name,
      title: candidate.currentTitle,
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
  console.log("Left out:");
  console.table(Object.entries(excluded).map(([reason, count]) => ({ reason: EXCLUDED_REASONS[reason], count })));
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}

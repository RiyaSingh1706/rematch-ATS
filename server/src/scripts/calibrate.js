// Measures SEM_LO and SEM_HI on our own candidates: npm run calibrate
import mongoose from "mongoose";
import { connectDatabase } from "../config/db.js";
import { cosineSimilarity } from "../matching/semantic.js";
import { Candidate } from "../models/Candidate.js";
import { embedTexts } from "../services/aiClient.js";
import { buildRoleText } from "../services/roleSearch.js";

// One simple role for each group of seed candidates. The group is saved as a tag on each person.
const ROLES = {
  backend: ["Backend Engineer", "Node.js or Java services", "REST APIs", "PostgreSQL", "Redis or Kafka", "Docker"],
  frontend: ["Frontend Engineer", "React in production", "TypeScript", "Modern CSS", "Web performance", "Jest tests"],
  data: ["Data Analyst", "SQL", "Python", "Dashboards and reports", "Data pipelines", "Experiment analysis"],
  devops: ["DevOps Engineer", "Kubernetes", "Terraform", "AWS", "CI/CD pipelines", "Monitoring and on-call"],
  product: ["Product Manager", "Roadmaps", "User research", "Product analytics", "Working with engineers"],
  design: ["Product Designer", "Figma", "Design systems", "Prototypes", "Usability testing"],
};

function percentile(numbers, share) {
  const sorted = numbers.toSorted((a, b) => a - b);
  return sorted[Math.round((sorted.length - 1) * share)];
}

try {
  await connectDatabase();
  const groups = Object.keys(ROLES);
  // The reserved people are for the evaluation later, so we do not learn anything from them now.
  const people = await Candidate.find({ embedding: { $exists: true }, tags: { $in: groups }, evaluationReserved: false })
    .select("tags +embedding")
    .lean();
  if (people.length < 100) throw new Error(`Only ${people.length} people have an embedding. Wait until the server says "0 left".`);

  const texts = Object.values(ROLES).map(([title, ...labels]) =>
    buildRoleText({ title, requirements: labels.map((label) => ({ label })) }),
  );
  const vectors = await embedTexts(texts, "query");

  const [all, right, wrong] = [[], [], []];
  groups.forEach((group, i) => {
    const same = [];
    const other = [];
    for (const { tags, embedding } of people) {
      (tags.includes(group) ? same : other).push(cosineSimilarity(vectors[i], embedding));
    }
    all.push({ role: group, "right people": percentile(same, 0.5).toFixed(3), "wrong people": percentile(other, 0.5).toFixed(3) });
    right.push(...same);
    wrong.push(...other);
  });

  console.log("Similarity of a typical person to each role:");
  console.table(all);
  // A typical wrong person gets 0, and only the closest right people get 1.
  const [low, high] = [percentile(wrong, 0.5), percentile(right, 0.95)];
  if (high - low < 0.02) throw new Error("Right and wrong people look the same. Send this table to Claude.");
  console.log("Put these two lines in server/src/matching/semantic.js:\n");
  console.log(`export const SEM_LO = ${low.toFixed(2)};`);
  console.log(`export const SEM_HI = ${high.toFixed(2)};`);
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}

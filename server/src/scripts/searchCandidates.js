// Try the search by meaning: npm run search -- "someone who makes websites load faster"
import mongoose from "mongoose";
import { connectDatabase } from "../config/db.js";
import { searchByMeaning } from "../services/embeddingService.js";

const text = process.argv.slice(2).join(" ").trim();

try {
  if (!text) throw new Error('Add what you are looking for, such as: npm run search -- "keeps servers running"');
  await connectDatabase();
  const people = await searchByMeaning(text);
  if (!people.length) throw new Error("Nobody was found. Check that the embeddings and the search indexes are ready.");

  console.log(`Closest in meaning to "${text}":`);
  console.table(
    people.map(({ name, currentTitle, skills, score }) => ({
      name,
      title: currentTitle,
      skills: skills.slice(0, 4).join(", "),
      score: score.toFixed(3),
    })),
  );
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}

import { VECTOR_INDEX } from "../config/searchIndexes.js";
import { Candidate } from "../models/Candidate.js";
import { embedTexts } from "./aiClient.js";

const BATCH_SIZE = 20;
const MAX_LETTERS = 7_500; // about as much as the model can read for one text

const NEEDS_EMBEDDING = { embedding: { $exists: false }, searchText: { $nin: [null, ""] } };

export const countWaiting = () => Candidate.countDocuments(NEEDS_EMBEDDING);

/** Embeds the next few people who have no embedding yet. Returns how many it did. */
export async function embedNextBatch() {
  const people = await Candidate.find(NEEDS_EMBEDDING).select("+searchText").limit(BATCH_SIZE).lean();
  if (!people.length) return 0;

  const texts = people.map(({ searchText }) => searchText.slice(0, MAX_LETTERS));
  const embeddings = await embedTexts(texts, "document");

  await Candidate.bulkWrite(
    people.map(({ _id, searchText }, i) => ({
      updateOne: {
        // If the profile changed while we waited, this embedding is already old, so it is not saved.
        filter: { _id, searchText },
        update: { $set: { embedding: embeddings[i] } },
        timestamps: false,
      },
    })),
  );
  return people.length;
}

/** The people whose profile is closest in meaning to the text, with the best first. */
export async function searchByMeaning(text, limit = 5) {
  const [queryVector] = await embedTexts([text.slice(0, MAX_LETTERS)], "query");
  return Candidate.aggregate([
    { $vectorSearch: { index: VECTOR_INDEX, path: "embedding", queryVector, numCandidates: limit * 20, limit } },
    {
      $project: {
        name: 1,
        currentTitle: 1,
        skills: "$profile.skills.name",
        score: { $meta: "vectorSearchScore" },
      },
    },
  ]);
}

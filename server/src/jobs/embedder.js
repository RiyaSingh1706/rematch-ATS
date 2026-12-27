import { setTimeout as sleep } from "node:timers/promises";
import { countWaiting, embedNextBatch } from "../services/embeddingService.js";

const SECOND = 1000;
const BETWEEN_BATCHES = 15 * SECOND; // stays below the free limit per minute
const WHEN_NOTHING_TO_DO = 20 * SECOND;
const AFTER_AN_ERROR = 60 * SECOND;
const LONGEST_WAIT = 30 * 60 * SECOND;

/**
 * Gives every candidate an embedding, for as long as the server runs. New and changed people have
 * no embedding, so they are picked up by themselves. It can stop at any time and carry on later.
 */
export async function startEmbedder() {
  let errors = 0;
  for (;;) {
    let wait = WHEN_NOTHING_TO_DO;
    try {
      const done = await embedNextBatch();
      errors = 0;
      if (done) {
        const left = await countWaiting();
        console.log(`Embeddings: ${done} done, ${left} left`);
        if (left) wait = BETWEEN_BATCHES;
      }
    } catch (err) {
      errors += 1;
      wait = Math.min(AFTER_AN_ERROR * 2 ** (errors - 1), LONGEST_WAIT);
      console.warn(`Embeddings: ${err.message} Next try in ${wait / AFTER_AN_ERROR} min.`);
    }
    await sleep(wait);
  }
}

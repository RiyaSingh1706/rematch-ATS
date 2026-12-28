// Gemini gives even very different texts some similarity, and very close ones never reach 1.
// So we stretch the part in between: SEM_LO or less becomes 0, and SEM_HI or more becomes 1.
// "npm run calibrate" measures both numbers on our own candidates.
export const SEM_LO = 0.60;
export const SEM_HI = 0.75;

const NOT_EMBEDDED_SCORE = 0.5; // we cannot compare this person yet, so they get the middle

/** How similar two embeddings are. Ours all have length 1, so multiplying them is enough. */
export function cosineSimilarity(a, b) {
  return a.reduce((sum, value, i) => sum + value * b[i], 0);
}

/** Turns a similarity into a score from 0 to 1. */
export function semanticScore(cosine, low = SEM_LO, high = SEM_HI) {
  if (cosine == null) return NOT_EMBEDDED_SCORE;
  return Math.min(1, Math.max(0, (cosine - low) / (high - low)));
}

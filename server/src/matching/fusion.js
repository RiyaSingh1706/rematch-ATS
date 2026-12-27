const RANK_OFFSET = 60;

/**
 * Merges ranked lists of ids into one (Reciprocal Rank Fusion).
 * Only the position in each list counts, because the scores of two kinds of search cannot be compared.
 */
export function fuseRankings(lists, limit = 60) {
  const scores = new Map();
  for (const list of lists) {
    list.forEach((id, index) => {
      const rank = index + 1;
      scores.set(id, (scores.get(id) ?? 0) + 1 / (RANK_OFFSET + rank));
    });
  }
  // With equal scores the id decides, so the same search always gives the same order.
  return [...scores]
    .map(([id, score]) => ({ id, score }))
    .sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : 1))
    .slice(0, limit);
}

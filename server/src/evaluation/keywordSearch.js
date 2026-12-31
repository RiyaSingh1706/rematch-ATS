// A plain keyword search with BM25, the formula that search engines use. It gives more points for rare
// words, and fewer for repeating a word or writing a long text. In code, so the result never changes.
const REPEAT_LIMIT = 1.2;
const LENGTH_EFFECT = 0.75;

const toWords = (text) => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

/** documents: [{ id, text }]. Returns a Map from id to its score for the query. */
export function scoreKeywords(query, documents) {
  const parsed = documents.map(({ id, text }) => {
    const words = toWords(text);
    const counts = new Map();
    for (const word of words) counts.set(word, (counts.get(word) ?? 0) + 1);
    return { id, length: words.length, counts };
  });
  const averageLength = parsed.reduce((sum, { length }) => sum + length, 0) / parsed.length || 1;

  const wanted = [...new Set(toWords(query))].map((word) => {
    const found = parsed.filter(({ counts }) => counts.has(word)).length;
    return { word, rarity: Math.log(1 + (parsed.length - found + 0.5) / (found + 0.5)) };
  });

  return new Map(
    parsed.map(({ id, length, counts }) => {
      const lengthPenalty = REPEAT_LIMIT * (1 - LENGTH_EFFECT + (LENGTH_EFFECT * length) / averageLength);
      const score = wanted.reduce((sum, { word, rarity }) => {
        const count = counts.get(word) ?? 0;
        return sum + (rarity * count * (REPEAT_LIMIT + 1)) / (count + lengthPenalty);
      }, 0);
      return [id, score];
    }),
  );
}

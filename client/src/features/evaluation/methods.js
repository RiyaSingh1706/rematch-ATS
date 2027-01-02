// The words for the ways of ranking in server/src/evaluation/methods.js.
export const CURRENT = "skills_only"; // what the app uses
export const FIRST_IDEA = "full";

export const METHODS = {
  keyword: { label: "Keyword search", note: "Counts shared words, like a normal search box (BM25)." },
  meaning: { label: "Search by meaning", note: "Compares the embeddings of the resume and the role." },
  skills_only: { label: "Rematch now: skills only", note: "Skills, experience and similar work. The match page uses these parts, and is stricter now about skills without proof." },
  no_ai: { label: "First idea, without AI reading", note: "The first idea, but skills are only compared by name." },
  no_opinion: { label: "First idea, no interview opinions", note: "No interview score, and only unsure about a failed interview." },
  no_history: { label: "First idea, no interview score", note: "The old reason still counts, but the interview score does not." },
  full: { label: "First idea: history in the score", note: "The old reason and the interview moved people up or down. Not used any more." },
};

export const METRICS = {
  precision5: { label: "Precision@5", note: "How many of the first 5 people are good or great." },
  recall10: { label: "Recall@10", note: "How many of all good and great people are in the first 10." },
  ndcg10: { label: "NDCG@10", note: "How close the first 10 are to the best possible order. 1 is perfect." },
};

export const showNumber = (value) => (value == null ? "none" : value.toFixed(2));
export const showPercent = (value) => `${Math.round(100 * value)}%`;

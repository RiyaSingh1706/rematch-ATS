// The words for the ways of ranking in server/src/evaluation/methods.js.
export const METHODS = {
  keyword: { label: "Keyword search", note: "Counts shared words, like a normal search box (BM25)." },
  meaning: { label: "Search by meaning", note: "Compares the embeddings of the resume and the role." },
  skills_only: { label: "No history, no old reason", note: "Our score from skills, experience and similar work only." },
  no_ai: { label: "Full, without AI reading", note: "Our full score, but skills are only compared by name." },
  no_opinion: { label: "No interview opinions", note: "No interview score, and only unsure about a failed interview." },
  no_history: { label: "No interview score", note: "The old reason still counts, but the interview score does not." },
  full: { label: "Our full score", note: "What the match page uses." },
};

export const METRICS = {
  precision5: { label: "Precision@5", note: "How many of the first 5 people are good or great." },
  recall10: { label: "Recall@10", note: "How many of all good and great people are in the first 10." },
  ndcg10: { label: "NDCG@10", note: "How close the first 10 are to the best possible order. 1 is perfect." },
};

export const showNumber = (value) => (value == null ? "none" : value.toFixed(2));
export const showPercent = (value) => `${Math.round(100 * value)}%`;

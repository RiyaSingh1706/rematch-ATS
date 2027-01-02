// The words for the ways of ranking in server/src/evaluation/methods.js.
export const CURRENT = "rematch"; // what the app uses

export const METHODS = {
  keyword: { label: "Keyword search", note: "Counts shared words, like a normal search box (BM25)." },
  meaning: { label: "Search by meaning", note: "Compares the embeddings of the resume and the role." },
  rematch: { label: "Rematch", note: "Exactly the score of the match page." },
  no_ai: { label: "Rematch, without AI reading", note: "The same score, but skills are only found by their name." },
  no_proof: { label: "Rematch, without AI or proof", note: "Only skill names, and a skill that is only listed counts as much as real work." },
};

// The first one is the main measure. That was decided before the grading.
export const METRICS = {
  ndcg10: { label: "NDCG@10", note: "How close the first 10 are to the best possible order. 1 is perfect." },
  precision5: { label: "Precision@5", note: "How many of the first 5 people are good or great." },
  recall10: { label: "Recall@10", note: "How many of all good and great people are in the first 10." },
};

export const showNumber = (value) => (value == null ? "none" : value.toFixed(2));
export const showPercent = (value) => `${Math.round(100 * value)}%`;

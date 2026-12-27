export const EMBEDDING_SIZE = 1536; // the same number as EMBED_DIM in the ai service

export const VECTOR_INDEX = "candidate_vector";
export const TEXT_INDEX = "candidate_text";

// Both live on the candidates collection. The free Atlas cluster allows three in total.
export const CANDIDATE_INDEXES = [
  {
    // Finds people whose profile means something similar.
    name: VECTOR_INDEX,
    type: "vectorSearch",
    definition: {
      fields: [
        { type: "vector", path: "embedding", numDimensions: EMBEDDING_SIZE, similarity: "cosine" },
        { type: "filter", path: "doNotContact" },
        { type: "filter", path: "consent.status" },
      ],
    },
  },
  {
    // Finds people whose profile has the same words.
    name: TEXT_INDEX,
    type: "search",
    definition: {
      mappings: {
        dynamic: false,
        fields: {
          searchText: { type: "string", analyzer: "lucene.english" },
          profile: {
            type: "document",
            fields: {
              skills: {
                type: "document",
                // "keyword" keeps a skill such as "node.js" in one piece.
                fields: { canonical: { type: "string", analyzer: "lucene.keyword" } },
              },
            },
          },
        },
      },
    },
  },
];

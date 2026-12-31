import mongoose from "mongoose";

const { Schema } = mongoose;

// The embeddings of the evaluation, kept for good, so a second run compares exactly the same numbers.
const evaluationEmbeddingSchema = new Schema(
  {
    key: { type: String, required: true, unique: true }, // a fingerprint of the text
    embedding: { type: [Number], required: true },
  },
  { timestamps: true, collection: "evaluationEmbeddings" },
);

export const EvaluationEmbedding = mongoose.model("EvaluationEmbedding", evaluationEmbeddingSchema);

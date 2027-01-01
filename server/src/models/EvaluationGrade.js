import mongoose from "mongoose";

const { Schema } = mongoose;

// How well one person fits one evaluation role, given by a human who has not seen any ranking.
const evaluationGradeSchema = new Schema(
  {
    round: { type: Number, required: true }, // see evaluation/rounds.js
    roleKey: { type: String, required: true },
    candidateId: { type: Schema.Types.ObjectId, required: true },
    grade: { type: Number, enum: [0, 1, 2, 3], required: true },
  },
  { timestamps: true, collection: "evaluationGrades" },
);

evaluationGradeSchema.index({ round: 1, roleKey: 1, candidateId: 1 }, { unique: true });

export const EvaluationGrade = mongoose.model("EvaluationGrade", evaluationGradeSchema);

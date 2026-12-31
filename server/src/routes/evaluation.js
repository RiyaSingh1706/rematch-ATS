import { Router } from "express";
import { z } from "zod";
import { isObjectId } from "../services/candidateService.js";
import {
  getGradingProgress, getLatestEvaluation, getPeopleToGrade, saveGrade, startEvaluation,
} from "../services/evaluationService.js";

const roleSchema = z.object({ roleKey: z.string().max(40) });
const personSchema = roleSchema.extend({ candidateId: z.string().refine(isObjectId, "is not a valid id") });
const gradeSchema = z.strictObject({ grade: z.number().int().min(0).max(3) });

export const evaluationRouter = Router();

evaluationRouter.get("/grades", async (req, res) => {
  res.json(await getGradingProgress());
});

evaluationRouter.get("/grades/:roleKey", async (req, res) => {
  res.json(await getPeopleToGrade(roleSchema.parse(req.params).roleKey));
});

evaluationRouter.put("/grades/:roleKey/:candidateId", async (req, res) => {
  const { roleKey, candidateId } = personSchema.parse(req.params);
  res.json(await saveGrade(roleKey, candidateId, gradeSchema.parse(req.body).grade));
});

evaluationRouter.post("/run", async (req, res) => {
  res.status(202).json(await startEvaluation());
});

// Both are null until somebody has started the comparison.
evaluationRouter.get("/latest", async (req, res) => {
  res.json(await getLatestEvaluation());
});

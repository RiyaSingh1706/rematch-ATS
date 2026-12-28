import { Router } from "express";
import { z } from "zod";
import { isObjectId } from "../services/candidateService.js";
import { listMatches } from "../services/matchRunService.js";

const idSchema = z.object({ id: z.string().refine(isObjectId, "is not a valid id") });

export const matchRunsRouter = Router();

matchRunsRouter.get("/:id/matches", async (req, res) => {
  res.json(await listMatches(idSchema.parse(req.params).id));
});

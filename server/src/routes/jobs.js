import { Router } from "express";
import { z } from "zod";
import { isObjectId } from "../services/candidateService.js";
import { getUpload, listUploads, retryUpload } from "../services/resumeService.js";

const idSchema = z.object({ id: z.string().refine(isObjectId, "is not a valid id") });

const retrySchema = z.strictObject({
  name: z.string().trim().min(1).max(120).optional(),
  email: z.string().trim().toLowerCase().pipe(z.email()).optional(),
});

export const jobsRouter = Router();

jobsRouter.get("/queue", async (req, res) => {
  res.json(await listUploads());
});

jobsRouter.get("/queue/:id", async (req, res) => {
  const { id } = idSchema.parse(req.params);
  res.json(await getUpload(id));
});

jobsRouter.post("/queue/:id/retry", async (req, res) => {
  const { id } = idSchema.parse(req.params);
  res.json(await retryUpload(id, retrySchema.parse(req.body ?? {})));
});

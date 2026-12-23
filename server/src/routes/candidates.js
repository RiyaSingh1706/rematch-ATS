import { Router } from "express";
import { z } from "zod";
import { BLOCKER_TYPES, CONSENT_STATUSES, OUTCOMES, STAGES } from "../models/constants.js";
import { getCandidate, isObjectId, listCandidates, updateCandidate } from "../services/candidateService.js";

const idSchema = z.object({ id: z.string().refine(isObjectId, "is not a valid id") });

const listSchema = z.object({
  q: z.string().trim().max(100).optional(),
  outcome: z.enum(OUTCOMES).optional(),
  stage: z.enum(STAGES).optional(),
  blocker: z.enum(BLOCKER_TYPES).optional(),
  tag: z.string().trim().toLowerCase().max(50).optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

const updateSchema = z
  .strictObject({
    name: z.string().trim().min(1).max(120),
    email: z.string().trim().toLowerCase().pipe(z.email()),
    phone: z.string().trim().max(40),
    location: z.string().trim().max(120),
    currentTitle: z.string().trim().max(120),
    tags: z.array(z.string().trim().toLowerCase().min(1).max(50)).max(20),
    doNotContact: z.boolean(),
    doNotContactReason: z.string().trim().max(300),
    consent: z.strictObject({
      status: z.enum(CONSENT_STATUSES),
      expiresAt: z.coerce.date().optional(),
    }),
  })
  .partial()
  .refine((body) => Object.keys(body).length > 0, "send at least one field to change");

export const candidatesRouter = Router();

candidatesRouter.get("/", async (req, res) => {
  res.json(await listCandidates(listSchema.parse(req.query)));
});

candidatesRouter.get("/:id", async (req, res) => {
  const { id } = idSchema.parse(req.params);
  res.json(await getCandidate(id));
});

candidatesRouter.patch("/:id", async (req, res) => {
  const { id } = idSchema.parse(req.params);
  res.json(await updateCandidate(id, updateSchema.parse(req.body)));
});

import { Router } from "express";
import { z } from "zod";
import { DECISIONS, DISMISS_REASONS } from "../models/constants.js";
import { isObjectId } from "../services/candidateService.js";
import { decideMatches } from "../services/tuningService.js";

const id = z.string().refine(isObjectId, "is not a valid id");
const idSchema = z.object({ id });

const decision = { decision: z.enum(DECISIONS), dismissReason: z.enum(DISMISS_REASONS).optional() };
const needsReason = (schema) =>
  schema.refine((body) => (body.decision === "dismissed") === Boolean(body.dismissReason), {
    path: ["dismissReason"],
    message: "is needed to dismiss someone, and only then",
  });

const oneSchema = needsReason(z.strictObject(decision));
const manySchema = needsReason(z.strictObject({ ids: z.array(id).min(1).max(100), ...decision }));

export const matchesRouter = Router();

// Several people at once, such as "shortlist these five".
matchesRouter.patch("/", async (req, res) => {
  const { ids, ...choice } = manySchema.parse(req.body);
  res.json({ items: await decideMatches(ids, choice) });
});

matchesRouter.patch("/:id", async (req, res) => {
  const choice = oneSchema.parse(req.body);
  const [match] = await decideMatches([idSchema.parse(req.params).id], choice);
  res.json(match);
});

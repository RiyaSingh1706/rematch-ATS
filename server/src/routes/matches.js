import { Router } from "express";
import { z } from "zod";
import { DECISIONS, DISMISS_REASONS, TONES } from "../models/constants.js";
import { isObjectId } from "../services/candidateService.js";
import { startOutreach } from "../services/outreachService.js";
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

const outreachSchema = z.strictObject({ tone: z.enum(TONES).default("warm") });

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

// Writes the three emails for one person. Someone who already has emails keeps them.
matchesRouter.post("/:id/outreach", async (req, res) => {
  const { id } = idSchema.parse(req.params);
  const { tone } = outreachSchema.parse(req.body ?? {});
  res.status(202).json(await startOutreach([id], { tone, user: req.user }));
});

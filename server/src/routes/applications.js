import { Router } from "express";
import { z } from "zod";
import { BLOCKER_TYPES, OUTCOMES, STAGES } from "../models/constants.js";
import { isObjectId, updateApplication } from "../services/candidateService.js";

const idSchema = z.object({ id: z.string().refine(isObjectId, "is not a valid id") });

const blockerSchema = z
  .strictObject({
    type: z.enum(BLOCKER_TYPES),
    detail: z.string().trim().max(500).default(""),
    skill: z.string().trim().toLowerCase().max(80).optional(),
  })
  .refine((blocker) => blocker.type !== "skill_gap" || blocker.skill, {
    path: ["skill"],
    message: "is required when the blocker is a skill gap",
  });

const updateSchema = z
  .strictObject({
    stageReached: z.enum(STAGES),
    outcome: z.enum(OUTCOMES),
    rating: z.number().min(1).max(5).nullable(),
    notes: z.string().max(5000),
    blocker: blockerSchema.nullable(), // null removes it
    blockerConfirmed: z.boolean(),
  })
  .partial()
  .refine((body) => Object.keys(body).length > 0, "send at least one field to change");

export const applicationsRouter = Router();

applicationsRouter.patch("/:id", async (req, res) => {
  const { id } = idSchema.parse(req.params);
  res.json(await updateApplication(id, updateSchema.parse(req.body), req.user));
});

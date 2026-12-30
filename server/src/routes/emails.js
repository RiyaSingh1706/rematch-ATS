import { Router } from "express";
import { z } from "zod";
import { TONES } from "../models/constants.js";
import { QUEUES } from "../outreach/state.js";
import { isObjectId } from "../services/candidateService.js";
import {
  approveMessage, editMessage, getMessage, listOutreach, recheckMessage, rewriteMessage, sendMessage, startOutreach,
} from "../services/outreachService.js";

const MOST_PEOPLE_AT_ONCE = 10; // two AI calls for each person

const id = z.string().refine(isObjectId, "is not a valid id");
const idSchema = z.object({ id });
const tone = z.enum(TONES);

const startSchema = z.strictObject({
  matchIds: z.array(id).min(1).max(MOST_PEOPLE_AT_ONCE, `can have up to ${MOST_PEOPLE_AT_ONCE} people at a time`),
  tone: tone.default("warm"),
});

const listSchema = z.object({
  queue: z.enum(Object.keys(QUEUES)).optional(),
  roleId: id.optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

// The version the recruiter was looking at. A newer text is never changed or approved by mistake.
const version = z.number().int().min(0);
const versionSchema = z.strictObject({ version });
const rewriteSchema = z.strictObject({ version, tone });
const editSchema = z.strictObject({
  version,
  subject: z.string().trim().max(200),
  body: z.string().trim().max(5000),
});

export const outreachRouter = Router();

outreachRouter.get("/", async (req, res) => {
  res.json(await listOutreach(listSchema.parse(req.query)));
});

outreachRouter.post("/", async (req, res) => {
  const { matchIds, tone: chosen } = startSchema.parse(req.body);
  res.status(202).json(await startOutreach([...new Set(matchIds)], { tone: chosen, user: req.user }));
});

outreachRouter.get("/:id", async (req, res) => {
  res.json(await getMessage(idSchema.parse(req.params).id));
});

outreachRouter.patch("/:id", async (req, res) => {
  const { id: messageId } = idSchema.parse(req.params);
  res.json(await editMessage(messageId, editSchema.parse(req.body)));
});

outreachRouter.post("/:id/rewrite", async (req, res) => {
  const { id: messageId } = idSchema.parse(req.params);
  res.status(202).json(await rewriteMessage(messageId, { ...rewriteSchema.parse(req.body), user: req.user }));
});

outreachRouter.post("/:id/check", async (req, res) => {
  const { id: messageId } = idSchema.parse(req.params);
  res.status(202).json(await recheckMessage(messageId, versionSchema.parse(req.body)));
});

outreachRouter.post("/:id/approve", async (req, res) => {
  const { id: messageId } = idSchema.parse(req.params);
  res.json(await approveMessage(messageId, { ...versionSchema.parse(req.body), user: req.user }));
});

outreachRouter.post("/:id/send", async (req, res) => {
  res.json(await sendMessage(idSchema.parse(req.params).id));
});

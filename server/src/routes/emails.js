import { Router } from "express";
import { z } from "zod";
import { REPLIES, TONES } from "../models/constants.js";
import { QUEUES } from "../outreach/state.js";
import { isObjectId } from "../services/candidateService.js";
import {
  editMessage, getMessage, listOutreach, recheckMessage, rewriteMessage, startOutreach,
} from "../services/outreachService.js";
import {
  approveMessage, cancelMessage, getSending, recordReply, restoreMessage, sendMessage, skipToNextFollowUp,
} from "../services/sendingService.js";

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
  candidateId: id.optional(),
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

const replySchema = z
  .strictObject({
    status: z.enum(REPLIES),
    note: z.string().trim().max(500).default(""),
    returnAt: z.coerce.date().optional(),
  })
  .refine(({ status, returnAt }) => (status === "not_now") === Boolean(returnAt), {
    path: ["returnAt"],
    message: "is needed for \"not now\", and only then",
  })
  .refine(({ returnAt }) => !returnAt || returnAt > new Date(), { path: ["returnAt"], message: "has to be in the future" });

export const outreachRouter = Router();

outreachRouter.get("/", async (req, res) => {
  res.json(await listOutreach(listSchema.parse(req.query)));
});

outreachRouter.post("/", async (req, res) => {
  const { matchIds, tone: chosen } = startSchema.parse(req.body);
  res.status(202).json(await startOutreach([...new Set(matchIds)], { tone: chosen, user: req.user }));
});

outreachRouter.get("/sending", async (req, res) => {
  res.json(await getSending());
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

// Each of these changes one email and answers with how it is now.
const change = (action) => async (req, res) => {
  const { id: messageId } = idSchema.parse(req.params);
  await action(messageId, req);
  res.json(await getMessage(messageId));
};

outreachRouter.post("/:id/approve", change((messageId, { body, user }) => approveMessage(messageId, { ...versionSchema.parse(body), user })));
outreachRouter.post("/:id/send", change((messageId, { body, user }) => sendMessage(messageId, { ...versionSchema.parse(body), user })));
outreachRouter.post("/:id/cancel", change((messageId, { user }) => cancelMessage(messageId, { user })));
outreachRouter.post("/:id/restore", change((messageId, { user }) => restoreMessage(messageId, { user })));
outreachRouter.patch("/:id/reply", change((messageId, { body, user }) => recordReply(messageId, { ...replySchema.parse(body), user })));
outreachRouter.post("/:id/skip-wait", change((messageId) => skipToNextFollowUp(messageId))); // only while we build

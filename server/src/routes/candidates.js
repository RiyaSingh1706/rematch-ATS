import { Router } from "express";
import { z } from "zod";
import { uploadFiles } from "../middleware/uploadFiles.js";
import { BLOCKER_TYPES, CONSENT_STATUSES, HEALTH_PROBLEMS, OUTCOMES, STAGES } from "../models/constants.js";
import { getCandidate, isObjectId, listCandidates, updateCandidate } from "../services/candidateService.js";
import { importCandidates } from "../services/importService.js";
import { getRoleMatches, startRoleCheck } from "../services/roleMatchService.js";
import { reextractResume, uploadResumes } from "../services/resumeService.js";

const idSchema = z.object({ id: z.string().refine(isObjectId, "is not a valid id") });

// A filter can be sent more than once, as in ?skill=react&skill=jest, so each one becomes a list.
const listOf = (schema) =>
  z.preprocess((value) => (value === undefined ? [] : [value].flat()), z.array(schema).max(10));

const text = z.string().trim().min(1).max(100);
const tag = z.string().trim().toLowerCase().min(1).max(50);
const rating = z.coerce.number().min(1).max(5);
const years = z.coerce.number().min(0).max(60);

// "blocker" means is, "blocker.not" means is not, and "rating.min" means at least.
const listSchema = z.object({
  q: z.string().trim().max(100).optional(),
  tag: listOf(tag),
  "tag.not": listOf(tag),
  blocker: listOf(z.enum(BLOCKER_TYPES)),
  "blocker.not": listOf(z.enum(BLOCKER_TYPES)),
  outcome: listOf(z.enum(OUTCOMES)),
  "outcome.not": listOf(z.enum(OUTCOMES)),
  stage: listOf(z.enum(STAGES)),
  "stage.min": listOf(z.enum(STAGES)),
  skill: listOf(text),
  "skill.not": listOf(text),
  title: listOf(text),
  "title.not": listOf(text),
  city: listOf(text),
  "city.not": listOf(text),
  "rating.min": listOf(rating),
  "rating.max": listOf(rating),
  "years.min": listOf(years),
  "years.max": listOf(years),
  health: listOf(z.enum(HEALTH_PROBLEMS)),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

// A month such as "2024-03", or nothing.
const month = z
  .string()
  .regex(/^(19|20)\d{2}-(0[1-9]|1[0-2])$/, "should look like 2024-03")
  .transform((value) => new Date(`${value}-01T00:00:00Z`))
  .optional();

const jobSchema = z
  .strictObject({
    title: z.string().trim().min(1, "is empty").max(120),
    company: z.string().trim().min(1, "is empty").max(120),
    start: month,
    end: month,
    highlights: z.array(z.string().trim().min(1).max(500)).max(30),
  })
  .refine((job) => !job.start || !job.end || job.end >= job.start, {
    path: ["end"],
    message: "is before the start",
  });

// The whole profile at once, after a person has checked it.
const profileSchema = z.strictObject({
  summary: z.string().trim().max(600),
  skills: z.array(z.strictObject({ name: z.string().trim().min(1).max(80), quote: z.string().max(1000) })).max(100),
  experience: z.array(jobSchema).max(40),
  education: z.array(z.string().trim().min(1).max(300)).max(20),
  totalYears: z.number().min(0).max(60).optional(),
});

const updateSchema = z
  .strictObject({
    name: z.string().trim().min(1).max(120),
    email: z.string().trim().toLowerCase().pipe(z.email()),
    phone: z.string().trim().max(40),
    location: z.string().trim().max(120),
    currentTitle: z.string().trim().max(120),
    profile: profileSchema,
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

const importSchema = z.strictObject({
  csv: z.string().min(1, "is empty"),
  commit: z.boolean().default(false), // false only checks the file and saves nothing
});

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
  res.json(await updateCandidate(id, updateSchema.parse(req.body), req.user));
});

candidatesRouter.post("/import", async (req, res) => {
  const body = importSchema.parse(req.body);
  res.status(body.commit ? 201 : 200).json(await importCandidates(body));
});

candidatesRouter.post("/upload", uploadFiles, async (req, res) => {
  res.status(202).json(await uploadResumes(req.files));
});

candidatesRouter.post("/:id/reextract", async (req, res) => {
  const { id } = idSchema.parse(req.params);
  res.status(202).json(await reextractResume(id));
});

// The open roles this person fits. "check" is null when nobody has asked yet.
candidatesRouter.get("/:id/role-matches", async (req, res) => {
  res.json(await getRoleMatches(idSchema.parse(req.params).id));
});

candidatesRouter.post("/:id/role-matches", async (req, res) => {
  const { id } = idSchema.parse(req.params);
  await startRoleCheck(id, "asked");
  res.status(202).json(await getRoleMatches(id));
});

import { Router } from "express";
import { z } from "zod";
import { REQUIREMENT_KINDS, ROLE_STATUSES, WORK_MODES } from "../models/constants.js";
import { isObjectId } from "../services/candidateService.js";
import { getLatestRun, startMatchRun } from "../services/matchRunService.js";
import {
  closeRole, createRole, deleteDraft, getRole, listRoles, parseRole, publishRole, updateRole,
} from "../services/roleService.js";

const idSchema = z.object({ id: z.string().refine(isObjectId, "is not a valid id") });

const listSchema = z.object({
  status: z.enum(ROLE_STATUSES).optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

const parseSchema = z.strictObject({
  text: z.string().trim().min(100, "is too short. Paste the whole job description").max(20_000, "is too long"),
});

const requirementSchema = z.strictObject({
  id: z.string().max(60).optional(),
  label: z.string().trim().min(1, "is empty").max(200),
  skill: z.string().trim().max(80).nullish(),
  kind: z.enum(REQUIREMENT_KINDS),
  weight: z.number().int().min(1).max(3),
});

// null means "not given", which is how the editor empties a field.
const years = z.number().min(0).max(60).nullish();
const pay = z.number().positive().max(1e12).nullish();
const shortText = z.string().trim().max(120).nullish();

const fields = z.strictObject({
  title: z.string().trim().min(1, "is empty").max(120),
  department: shortText,
  location: shortText,
  workMode: z.enum(WORK_MODES).nullish(),
  minYears: years,
  maxYears: years,
  compMin: pay,
  compMax: pay,
  currency: z.string().trim().toUpperCase().length(3, "should have three letters, such as INR").nullish(),
  description: z.string().trim().max(20_000),
  requirements: z.array(requirementSchema).max(40),
});

const isInOrder = (min, max) => min == null || max == null || min <= max;
const checkOrder = (schema) =>
  schema
    .refine((role) => isInOrder(role.minYears, role.maxYears), {
      path: ["maxYears"],
      message: "is lower than the minimum years",
    })
    .refine((role) => isInOrder(role.compMin, role.compMax), {
      path: ["compMax"],
      message: "is lower than the minimum pay",
    });

const createSchema = checkOrder(fields);
const updateSchema = checkOrder(fields.partial());

export const rolesRouter = Router();

rolesRouter.get("/", async (req, res) => {
  res.json(await listRoles(listSchema.parse(req.query)));
});

rolesRouter.post("/", async (req, res) => {
  res.status(201).json(await createRole(createSchema.parse(req.body)));
});

rolesRouter.post("/parse", async (req, res) => {
  res.json(await parseRole(parseSchema.parse(req.body).text));
});

rolesRouter.get("/:id", async (req, res) => {
  res.json(await getRole(idSchema.parse(req.params).id));
});

rolesRouter.patch("/:id", async (req, res) => {
  const { id } = idSchema.parse(req.params);
  res.json(await updateRole(id, updateSchema.parse(req.body)));
});

rolesRouter.delete("/:id", async (req, res) => {
  await deleteDraft(idSchema.parse(req.params).id);
  res.status(204).end();
});

rolesRouter.post("/:id/publish", async (req, res) => {
  res.json(await publishRole(idSchema.parse(req.params).id));
});

rolesRouter.post("/:id/close", async (req, res) => {
  res.json(await closeRole(idSchema.parse(req.params).id));
});

rolesRouter.post("/:id/match-runs", async (req, res) => {
  res.status(202).json(await startMatchRun(idSchema.parse(req.params).id));
});

// "run" is null when nobody has looked for people yet.
rolesRouter.get("/:id/match-runs/latest", async (req, res) => {
  res.json({ run: await getLatestRun(idSchema.parse(req.params).id) });
});

import { AppError } from "../middleware/errors.js";
import { Role } from "../models/Role.js";
import { readJobDescription } from "./aiClient.js";
import { startMatchRun } from "./matchRunService.js";
import { buildRoleDraft, cleanRequirements } from "./roleDraft.js";
import { getRoleWarnings } from "./roleWarnings.js";

const withWarnings = (role) => ({ ...role.toObject({ versionKey: false }), warnings: getRoleWarnings(role) });

async function findRole(id) {
  const role = await Role.findById(id);
  if (!role) throw new AppError(404, "ROLE_NOT_FOUND", "This role does not exist.");
  return role;
}

/** Reads a pasted job description. Nothing is saved, so a person can correct it first. */
export async function parseRole(text) {
  const answer = await readJobDescription(text);
  if (!answer.is_job_description) {
    throw new AppError(422, "NOT_A_JOB", "This text does not look like a job description.");
  }
  const draft = buildRoleDraft(answer, text);
  return { ...draft, warnings: getRoleWarnings(draft) };
}

export async function listRoles({ status, page, pageSize }) {
  const filter = status ? { status } : {};
  const [items, total] = await Promise.all([
    Role.find(filter, "title department location workMode status openedAt updatedAt requirements.kind")
      .sort({ updatedAt: -1, _id: 1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean(),
    Role.countDocuments(filter),
  ]);
  return { items, total, page, pageSize };
}

export async function getRole(id) {
  return withWarnings(await findRole(id));
}

export async function createRole({ requirements, ...details }) {
  return withWarnings(await Role.create({ ...details, requirements: cleanRequirements(requirements) }));
}

export async function updateRole(id, { requirements, ...changes }) {
  const role = await findRole(id);
  role.set(changes);
  if (requirements) role.requirements = cleanRequirements(requirements);
  if (role.status === "open" && !role.requirements.length) throw needsRequirement();
  // Something else to look for now, so the old embedding no longer fits.
  if (["title", "description", "requirements"].some((field) => role.isModified(field))) role.embedding = undefined;
  await role.save();
  return withWarnings(role);
}

const needsRequirement = () =>
  new AppError(409, "NO_REQUIREMENTS", "Add at least one requirement, so there is something to match people on.");

/** Opens the role and starts looking for people right away. */
export async function publishRole(id) {
  const role = await findRole(id);
  if (!role.requirements.length) throw needsRequirement();
  if (role.status !== "open") role.set({ status: "open", openedAt: new Date() });
  await role.save();
  await startMatchRun(id);
  return withWarnings(role);
}

export async function closeRole(id) {
  const role = await findRole(id);
  if (role.status !== "open") throw new AppError(409, "NOT_OPEN", "Only an open role can be closed.");
  role.status = "closed";
  await role.save();
  return withWarnings(role);
}

export async function deleteDraft(id) {
  const role = await findRole(id);
  if (role.status !== "draft") {
    throw new AppError(409, "NOT_A_DRAFT", "Only a draft can be deleted. Close this role instead.");
  }
  await role.deleteOne();
}

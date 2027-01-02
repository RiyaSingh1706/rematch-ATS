import { cosineSimilarity, semanticScore } from "../matching/semantic.js";
import { scoreCandidate } from "../matching/scoreCandidate.js";
import { AppError } from "../middleware/errors.js";
import { Application } from "../models/Application.js";
import { Candidate } from "../models/Candidate.js";
import { Role } from "../models/Role.js";
import { RoleMatch } from "../models/RoleMatch.js";
import { AiError } from "../services/aiClient.js";
import { readEvidence } from "../services/evidenceService.js";
import { findReason } from "../services/roleMatchService.js";
import { getRoleEmbedding } from "../services/roleSearch.js";
import { willRetry } from "./retries.js";

const READ_BY_AI = 3; // one AI call for each role, so only the best roles are read closely

const byFit = (a, b) => b.fit - a.fit || (String(a.role._id) < String(b.role._id) ? -1 : 1);

const missingMusts = ({ requirements }, evidence) => {
  const verdicts = new Map(evidence.map(({ requirementId, verdict }) => [requirementId, verdict]));
  return requirements.filter(({ id, kind }) => kind === "must" && ["listed", "not_evidenced"].includes(verdicts.get(id))).map(({ label }) => label);
};

/** The match engine the other way around: one person, all open roles. The rules and the score are the same. */
export async function matchCandidate(job) {
  const { candidateId } = job.payload;
  const [found, applications, openRoles] = await Promise.all([
    Candidate.findById(candidateId).select("+embedding").lean(),
    Application.find({ candidateId }).lean(),
    Role.find({ status: "open" }).lean(),
  ]);
  if (!found) throw new AppError(404, "CANDIDATE_NOT_FOUND", "This candidate does not exist any more.");
  await RoleMatch.updateOne({ candidateId }, { $set: { status: "running" }, $unset: { error: 1 } });

  const { embedding, ...candidate } = found;
  const roles = openRoles.filter(({ _id }) => !findReason(candidate, applications, _id));
  const firstLook = [];
  for (const role of roles) {
    const similarity = embedding?.length ? cosineSimilarity(await getRoleEmbedding(role), embedding) : null;
    const input = { candidate, applications, role, sem: semanticScore(similarity) };
    firstLook.push({ role, input, ...scoreCandidate(input) });
  }

  const results = [];
  let aiFailed = false;
  for (const { role, input, ...first } of firstLook.sort(byFit).slice(0, READ_BY_AI)) {
    let evidence;
    try {
      evidence = aiFailed ? undefined : (await readEvidence(role, [candidate])).evidence.get(candidateId);
    } catch (err) {
      // The same as in a match run: try later, and in the end a fit without proof beats no fit.
      if (!(err instanceof AiError) || willRetry(err, job.attempts)) throw err;
      aiFailed = true;
    }
    const result = evidence ? scoreCandidate({ ...input, evidence }) : first;
    results.push({ role, ...result, confidence: evidence ? result.confidence : "low" });
  }

  await RoleMatch.updateOne(
    { candidateId },
    {
      status: "done",
      rolesChecked: roles.length,
      aiFailed,
      checkedAt: new Date(),
      items: results.sort(byFit).map(({ role, fit, confidence, blockerCheck, evidence }) => ({
        roleId: role._id, fit, confidence, blockerCheck, missing: missingMusts(role, evidence),
      })),
    },
  );
  return { candidateId, roles: roles.length };
}

/** Tells the candidate page what went wrong. While we still try again, it keeps saying that we are looking. */
export async function noteRoleMatchProblem(job, error, isTryingAgain) {
  await RoleMatch.updateOne(
    { candidateId: job.payload.candidateId },
    isTryingAgain ? { status: "queued", error } : { status: "failed", error },
  );
}

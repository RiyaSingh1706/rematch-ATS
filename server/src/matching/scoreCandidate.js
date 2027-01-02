import { checkBlocker } from "./blockerCheck.js";
import { rateConfidence } from "./confidence.js";
import { estimateYearsNow, experienceScore } from "./experience.js";
import { calculateFit } from "./finalFit.js";
import { latestApplication, pastScore } from "./pastSignal.js";
import { gradeProof } from "./proof.js";
import { matchRequirements, requirementScore } from "./requirements.js";

/**
 * Puts all the rules together for one person and one role. Two answers stay apart: "fit" says if they can do the
 * job, and "blockerCheck" says if it makes sense to contact them again. History never changes the fit.
 * "sem" says how close the meaning of the resume is to the role, from 0 to 1.
 * "evidence" is the closer look by AI. Without it, we take a first look ourselves.
 */
export function scoreCandidate({ candidate, applications, role, sem, evidence, now = new Date() }) {
  const { requirements } = role;
  const application = latestApplication(applications);
  const resumeDate = candidate.resume?.uploadedAt ?? application?.appliedAt;
  const yearsNow = estimateYearsNow(candidate.profile?.totalYears, resumeDate, now);
  const checkedEvidence = gradeProof(evidence ?? matchRequirements(requirements, candidate), { requirements, candidate });

  const scores = {
    must: requirementScore("must", requirements, checkedEvidence),
    nice: requirementScore("nice", requirements, checkedEvidence),
    exp: experienceScore(yearsNow, role),
    sem,
    past: pastScore(application), // kept next to the score, but it does not count in the fit
  };
  const blockerCheck = checkBlocker({ application, candidate, role, yearsNow });

  return {
    applicationId: application?._id,
    yearsNow,
    scores,
    blockerCheck,
    fit: calculateFit(scores, role.weights),
    ...rateConfidence({ candidate, application, resumeDate, requirements, evidence: checkedEvidence, now }),
    evidence: checkedEvidence,
  };
}

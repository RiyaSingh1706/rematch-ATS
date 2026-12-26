import { AppError } from "../middleware/errors.js";
import { BackgroundJob } from "../models/BackgroundJob.js";
import { Candidate } from "../models/Candidate.js";
import { extractResume } from "../services/aiClient.js";
import { buildSearchText } from "../services/candidateText.js";
import { buildProfile, hasOrdersForAi } from "../services/resumeProfile.js";

async function askAi(job) {
  if (job.aiAnswer) return job.aiAnswer;
  const answer = await extractResume(job.payload.text);
  await BackgroundJob.updateOne({ _id: job._id }, { aiAnswer: answer });
  return answer;
}

/** Reads one resume, then adds a new candidate or updates the one we already have. */
export async function readResume(job) {
  const { text, textHash, fileName, uploadedAt, candidateId, typedDetails } = job.payload;

  const answer = await askAi(job);
  if (!answer.is_resume) {
    throw new AppError(422, "NOT_A_RESUME", "This file does not look like a resume.");
  }

  const { details, profile } = buildProfile(answer, text, uploadedAt);
  const name = typedDetails?.name ?? details.name;
  const email = typedDetails?.email ?? details.email;

  const existing = candidateId ? await Candidate.findById(candidateId) : email && (await Candidate.findOne({ email }));
  if (candidateId && !existing) throw new AppError(404, "CANDIDATE_NOT_FOUND", "This candidate no longer exists.");
  if (!existing && !(name && email)) {
    const missing = [!name && "name", !email && "email address"].filter(Boolean).join(" or ");
    throw new AppError(422, "MISSING_DETAILS", `The resume has no clear ${missing}.`);
  }

  // For someone we know, the resume brings a newer profile. What people typed in stays as it is.
  const candidate = existing ?? new Candidate({ name, email });
  candidate.phone ||= details.phone;
  candidate.location ||= details.location;
  candidate.currentTitle = details.currentTitle ?? candidate.currentTitle;
  candidate.resume = { fileName, rawText: text, textHash, uploadedAt, hasOrdersForAi: hasOrdersForAi(text) };
  candidate.profile = profile;
  candidate.profileStatus = "extracted";
  candidate.searchText = buildSearchText(candidate);
  await candidate.save();

  return { candidateId: candidate._id, name: candidate.name, action: existing ? "updated" : "added" };
}

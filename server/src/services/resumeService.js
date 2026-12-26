import { AppError } from "../middleware/errors.js";
import { BackgroundJob } from "../models/BackgroundJob.js";
import { Candidate } from "../models/Candidate.js";
import { hashText } from "./candidateText.js";
import { readResumeFile } from "./resumeText.js";

const RECENT_UPLOADS = 50;

// What the screen needs to know about a job. The resume text stays on the server.
function toUpload(job) {
  return {
    id: job._id,
    fileName: job.payload.fileName,
    status: job.status,
    isRetrying: job.status === "queued" && job.attempts > 0,
    error: job.status === "done" ? null : (job.error ?? null),
    result: job.result ?? null,
    createdAt: job.createdAt,
  };
}

async function queueFile({ buffer, originalname: fileName }) {
  let text;
  try {
    text = await readResumeFile(buffer, fileName);
  } catch (err) {
    if (!(err instanceof AppError)) throw err;
    return { fileName, status: "rejected", message: err.message };
  }

  const textHash = hashText(text);
  const known = await Candidate.findOne({ "resume.textHash": textHash }, "name").lean();
  if (known) {
    return {
      fileName,
      status: "duplicate",
      message: `We already have this resume for ${known.name}.`,
      candidateId: known._id,
    };
  }

  const sameFile = { type: "read_resume", "payload.textHash": textHash };
  if (await BackgroundJob.exists({ ...sameFile, status: { $in: ["queued", "running"] } })) {
    return { fileName, status: "duplicate", message: "This resume is already waiting to be read." };
  }
  await BackgroundJob.deleteMany({ ...sameFile, status: "failed" }); // the new upload replaces it

  const job = await BackgroundJob.create({
    type: "read_resume",
    payload: { fileName, text, textHash, uploadedAt: new Date() },
  });
  return { fileName, status: "queued", jobId: job._id };
}

/** Checks each file and puts the good ones in the queue. One bad file does not stop the others. */
export async function uploadResumes(files) {
  const results = [];
  // One after another, so the same resume twice in one upload is noticed.
  for (const file of files) results.push(await queueFile(file));
  return { files: results };
}

export async function listUploads() {
  const jobs = await BackgroundJob.find({ type: "read_resume" })
    .select("-payload.text")
    .sort({ createdAt: -1, _id: -1 })
    .limit(RECENT_UPLOADS)
    .lean();
  return { items: jobs.map(toUpload), total: jobs.length, page: 1, pageSize: RECENT_UPLOADS };
}

export async function getUpload(id) {
  const job = await BackgroundJob.findOne({ _id: id, type: "read_resume" }).select("-payload.text").lean();
  if (!job) throw new AppError(404, "JOB_NOT_FOUND", "This upload does not exist any more.");
  return toUpload(job);
}

/** Tries a failed resume again. The person can fill in a name or email that the resume did not have. */
export async function retryUpload(id, typedDetails) {
  const job = await BackgroundJob.findOneAndUpdate(
    { _id: id, type: "read_resume", status: "failed" },
    {
      $set: {
        status: "queued",
        attempts: 0,
        runAfter: new Date(),
        ...(typedDetails && { "payload.typedDetails": typedDetails }),
      },
      $unset: { error: 1, finishedAt: 1 },
    },
    { returnDocument: "after" },
  ).lean();
  if (!job) throw new AppError(409, "NOT_FAILED", "Only a resume that failed can be tried again.");
  return toUpload(job);
}

/** Reads the saved resume of a candidate again. */
export async function reextractResume(candidateId) {
  const candidate = await Candidate.findById(candidateId, "resume").lean();
  if (!candidate) throw new AppError(404, "CANDIDATE_NOT_FOUND", "This candidate does not exist.");
  if (!candidate.resume?.rawText) throw new AppError(409, "NO_RESUME", "This candidate has no resume to read.");

  const waiting = await BackgroundJob.findOne({
    type: "read_resume",
    "payload.candidateId": candidateId,
    status: { $in: ["queued", "running"] },
  }).lean();
  if (waiting) return toUpload(waiting);

  const { fileName, rawText, textHash, uploadedAt } = candidate.resume;
  const job = await BackgroundJob.create({
    type: "read_resume",
    payload: { fileName, text: rawText, textHash, uploadedAt, candidateId },
  });
  return toUpload(job);
}

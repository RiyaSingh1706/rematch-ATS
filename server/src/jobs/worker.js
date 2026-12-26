import { setTimeout as sleep } from "node:timers/promises";
import { AppError } from "../middleware/errors.js";
import { BackgroundJob } from "../models/BackgroundJob.js";
import { AiError } from "../services/aiClient.js";
import { readResume } from "./readResume.js";
import { suggestBlocker } from "./suggestBlocker.js";

const HANDLERS = { read_resume: readResume, suggest_blocker: suggestBlocker };

const SECOND = 1000;
const POLL_EVERY = 2 * SECOND;
const MAX_ATTEMPTS = 5;
// A job that has been running for longer than this belonged to a server that stopped.
const LOCK_LASTS = 120 * SECOND;

// Waits 15 seconds, then 30, 60 and 120. A reached limit needs at least a minute to clear.
function waitBeforeRetry(code, attempts) {
  const wait = 15 * SECOND * 2 ** (attempts - 1);
  return code === "AI_BUSY" ? Math.max(wait, 60 * SECOND) : wait;
}

// Finding and locking happen in one step, so two workers can never take the same job.
function takeNextJob() {
  const now = new Date();
  return BackgroundJob.findOneAndUpdate(
    {
      $or: [
        { status: "queued", runAfter: { $lte: now } },
        { status: "running", lockedAt: { $lt: new Date(now - LOCK_LASTS) } },
      ],
    },
    { $set: { status: "running", lockedAt: now }, $inc: { attempts: 1 } },
    { sort: { runAfter: 1 }, returnDocument: "after" },
  )
    .select("+aiAnswer")
    .lean();
}

// If our lock ran out and another worker took over, its result counts and ours is ignored.
function saveJob(job, update) {
  return BackgroundJob.updateOne({ _id: job._id, status: "running", lockedAt: job.lockedAt }, update);
}

async function handleFailure(job, err) {
  const isKnown = err instanceof AppError || err instanceof AiError;
  if (!isKnown) console.error(`Job ${job.type} failed:`, err);

  const error = {
    code: isKnown ? err.code : "INTERNAL_ERROR",
    message: isKnown ? err.message : "Something went wrong while doing this.",
  };
  const canRetry = err instanceof AppError ? false : (err.canRetry ?? true);

  if (canRetry && job.attempts < MAX_ATTEMPTS) {
    const runAfter = new Date(Date.now() + waitBeforeRetry(err.code, job.attempts));
    await saveJob(job, { status: "queued", runAfter, error, $unset: { lockedAt: 1 } });
  } else {
    await saveJob(job, { status: "failed", finishedAt: new Date(), error, $unset: { lockedAt: 1 } });
  }
}

/** Does one waiting job. Returns false when there was nothing to do. */
export async function runNextJob() {
  const job = await takeNextJob();
  if (!job) return false;

  try {
    if (job.attempts > MAX_ATTEMPTS) throw new AppError(500, "GAVE_UP", "This was tried several times and never finished.");
    const result = await HANDLERS[job.type](job);
    await saveJob(job, {
      status: "done",
      finishedAt: new Date(),
      result,
      // The candidate has the resume text now, so we do not keep a second copy here.
      $unset: { lockedAt: 1, error: 1, aiAnswer: 1, "payload.text": 1 },
    });
  } catch (err) {
    await handleFailure(job, err);
  }
  return true;
}

/** Works through the queue one job at a time, for as long as the server runs. */
export async function startWorker() {
  for (;;) {
    try {
      const didSomething = await runNextJob();
      if (!didSomething) await sleep(POLL_EVERY);
    } catch (err) {
      console.error(`The worker could not reach the queue: ${err.message}`);
      await sleep(5 * POLL_EVERY);
    }
  }
}

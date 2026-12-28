import { LoaderCircle } from "lucide-react";
import { isUnfinished } from "./queries.js";

const STEPS = {
  searching: "Searching everyone in the pool.",
  reading: "This is the first ranking. AI is reading the best 15 resumes now, so the order can still change.",
};

function describe({ status, step, error }) {
  if (status === "queued" && step !== "waiting") return "Waiting to start.";
  if (step === "waiting") {
    const problem = error?.code === "AI_BUSY" ? "AI is busy right now." : (error?.message ?? "Something did not work.");
    return `${problem} You can wait here. We try again by ourselves in a minute or two.`;
  }
  return STEPS[step] ?? "Starting.";
}

/** What the match is doing now, or what went wrong. Shows nothing when all is well. */
export function RunStatus({ run }) {
  if (isUnfinished(run)) {
    return (
      <p role="status" className="flex items-start gap-2 rounded-xl bg-accent-soft px-4 py-3">
        <LoaderCircle size={18} aria-hidden="true" className="mt-px shrink-0 animate-spin motion-reduce:animate-none" />
        {describe(run)}
      </p>
    );
  }
  if (run.status === "failed") {
    return (
      <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-danger">
        The match did not finish. {run.error?.message}
      </p>
    );
  }
  if (run.aiFailed) {
    return (
      <p role="status" className="rounded-xl bg-warn-soft px-4 py-3 text-warn">
        AI was too busy to check the proof, so this ranking only compares skill names. Run it again later.
      </p>
    );
  }
  return null;
}

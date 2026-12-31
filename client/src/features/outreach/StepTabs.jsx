import { FastForward } from "lucide-react";
import { Link } from "react-router";
import { Button } from "../../components/Button.jsx";
import { EMAIL_STEPS } from "../../lib/labels.js";
import { describeWhen, isLeaving } from "./delivery.js";
import { useSending, useSkipWait } from "./queries.js";
import { StateBadge } from "./StateBadge.jsx";

// Only while we build: nobody wants to wait four days to see a follow-up.
function SkipWait({ id }) {
  const skip = useSkipWait(id);
  return (
    <div className="mb-4 flex flex-wrap items-center gap-3">
      <Button disabled={skip.isPending} onClick={() => skip.mutate()}>
        <FastForward size={14} aria-hidden="true" />
        Skip to the next follow-up
      </Button>
      <p className="text-muted">Only for testing. It acts as if the days have passed.</p>
      {skip.isError && <p role="alert" className="text-danger">{skip.error.message}</p>}
    </div>
  );
}

/** The timeline: the first email and its two follow-ups. Each one needs its own approval. */
export function StepTabs({ steps, currentId }) {
  const { data: sending } = useSending();
  const isWaiting = steps.some((item) => item.step > 1 && item.state === "scheduled" && !isLeaving(item));
  return (
    <>
      <nav aria-label="Emails to this person" className="mb-4">
        <ol className="grid gap-2 sm:grid-cols-3">
          {steps.map((item) => (
            <li key={item._id}>
              <Link
                to={`/outreach/${item._id}`}
                aria-current={item._id === currentId ? "page" : undefined}
                className={`block h-full rounded-xl border px-4 py-3 ${
                  item._id === currentId ? "border-accent bg-accent-soft" : "border-line bg-surface hover:bg-hover"
                }`}
              >
                <span className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium">{EMAIL_STEPS[item.step]}</span>
                  <StateBadge state={item.state} />
                </span>
                <span className="mt-1 block text-muted">{describeWhen(item)}</span>
              </Link>
            </li>
          ))}
        </ol>
      </nav>
      {sending?.canSkipTime && isWaiting && <SkipWait id={currentId} />}
    </>
  );
}

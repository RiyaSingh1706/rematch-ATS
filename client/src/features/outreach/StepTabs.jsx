import { Link } from "react-router";
import { EMAIL_STEPS } from "../../lib/labels.js";
import { StateBadge } from "./StateBadge.jsx";

/** The first email and its two follow-ups. Each one needs its own approval. */
export function StepTabs({ steps, currentId }) {
  return (
    <nav aria-label="Emails to this person" className="mb-4 grid gap-2 sm:grid-cols-3">
      {steps.map(({ _id, step, state }) => (
        <Link
          key={_id}
          to={`/outreach/${_id}`}
          aria-current={_id === currentId ? "page" : undefined}
          className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3 ${
            _id === currentId ? "border-accent bg-accent-soft" : "border-line bg-surface hover:bg-hover"
          }`}
        >
          <span className="font-medium">{EMAIL_STEPS[step]}</span>
          <StateBadge state={state} />
        </Link>
      ))}
    </nav>
  );
}

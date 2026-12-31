import { FUNNEL_STEPS } from "../../lib/labels.js";
import { STEP_COLORS } from "./stepColors.js";

const STEPS = Object.keys(FUNNEL_STEPS);

function describeShare(total, i) {
  if (i === 0) return "for all roles together";
  const before = total[STEPS[i - 1]];
  if (!before) return "nobody yet";
  const share = (100 * total[STEPS[i]]) / before;
  const shown = share > 0 && share < 1 ? "under 1" : Math.round(share);
  return `${shown}% of ${FUNNEL_STEPS[STEPS[i - 1]].toLowerCase()}`;
}

/** The way from a match to an interested person, as five numbers. */
export function StepsPanel({ total }) {
  return (
    <section aria-label="From found to interested">
      <ol className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {STEPS.map((step, i) => (
          <li key={step} className={`rounded-xl px-4 py-4 ${STEP_COLORS[step].tile} ${i === 0 ? "max-sm:col-span-2" : ""}`}>
            <p className="flex items-center gap-2 font-medium">
              <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-full ${STEP_COLORS[step].dot}`} />
              {FUNNEL_STEPS[step]}
            </p>
            <p className={`my-1 text-4xl font-semibold tracking-tight ${total[step] ? "" : "text-muted"}`}>{total[step]}</p>
            <p className="text-xs">{describeShare(total, i)}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

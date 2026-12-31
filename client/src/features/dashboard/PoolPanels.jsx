import { Link } from "react-router";
import { HorizontalBars } from "../../components/HorizontalBars.jsx";
import { Panel } from "../../components/Panel.jsx";
import { BLOCKERS, HEALTH_PROBLEMS } from "../../lib/labels.js";

function Key({ className, children }) {
  return (
    <span className="flex items-center gap-1.5">
      <span aria-hidden="true" className={`size-2.5 rounded-xs ${className}`} />
      {children}
    </span>
  );
}

/** Why past candidates were not hired, and how many of them deserve a second look. */
export function BlockerPanel({ blockers, secondLook, people }) {
  const past = blockers.filter(({ isPast }) => isPast).map(({ type }) => `blocker=${type}`).join("&");
  if (!blockers.length) return <Panel title="Why people were not hired"><p className="text-muted">No reasons recorded yet.</p></Panel>;
  return (
    <Panel title="Why people were not hired">
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1">
        <p className="text-4xl font-semibold tracking-tight">{secondLook}</p>
        <p className="min-w-48 flex-1">
          of {people} people once missed out for a reason that no longer counts.{" "}
          {past && <Link to={`/candidates?${past}`} className="text-accent underline underline-offset-4">See them</Link>}
        </p>
      </div>
      <HorizontalBars
        title="People for each reason"
        labelWidth={160}
        color="var(--found)"
        quietColor="var(--quiet)"
        rows={blockers.map(({ type, people: value, isPast }) => ({
          label: BLOCKERS[type], value, isMain: isPast, to: `/candidates?blocker=${type}`,
        }))}
      />
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        <Key className="bg-found">No longer counts</Key>
        <Key className="bg-quiet">Can still count</Key>
      </div>
    </Panel>
  );
}

/** What is missing or old in the pool. Each line opens exactly the people it counts. */
export function HealthPanel({ health, people }) {
  return (
    <Panel title="Gaps in the pool">
      <ul className="-mx-2 -mb-2 grid">
        {Object.entries(HEALTH_PROBLEMS).map(([problem, label]) => (
          <li key={problem}>
            <Link to={`/candidates?health=${problem}`} className="block rounded-lg px-2 py-2 hover:bg-hover">
              <span className="flex items-baseline justify-between gap-4">
                {label}
                <span className="font-semibold tabular-nums">{health[problem]}</span>
              </span>
              <span aria-hidden="true" className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-replied/20">
                <span className="block h-full rounded-full bg-replied" style={{ width: `${(100 * health[problem]) / (people || 1)}%` }} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-muted">Each bar is a share of all {people} people.</p>
    </Panel>
  );
}

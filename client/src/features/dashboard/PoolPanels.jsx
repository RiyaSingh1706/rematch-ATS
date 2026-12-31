import { Link } from "react-router";
import { HorizontalBars } from "../../components/HorizontalBars.jsx";
import { Panel } from "../../components/Panel.jsx";
import { BLOCKERS, HEALTH_PROBLEMS } from "../../lib/labels.js";

/** Why past candidates were not hired. Each reason links to exactly the people it counts. */
export function BlockerPanel({ blockers }) {
  return (
    <Panel title="Why people were not hired">
      {blockers.length === 0 ? (
        <p className="text-muted">No reasons recorded yet.</p>
      ) : (
        <>
          <HorizontalBars
            title="People for each reason"
            labelWidth={170}
            rows={blockers.map(({ type, people }) => ({ label: BLOCKERS[type], value: people, to: `/candidates?blocker=${type}` }))}
          />
          <p className="mt-3 text-muted">Click a reason to see the people. Somebody with several applications can have more than one.</p>
        </>
      )}
    </Panel>
  );
}

/** What is missing or old in the pool. */
export function HealthPanel({ health, people }) {
  return (
    <Panel title="Health of the pool">
      <ul>
        {Object.entries(HEALTH_PROBLEMS).map(([problem, label]) => (
          <li key={problem} className="border-t border-line first:border-t-0">
            <Link to={`/candidates?health=${problem}`} className="flex items-baseline justify-between gap-4 py-2 hover:underline">
              {label}
              <span className="tabular-nums">
                <span className="font-semibold">{health[problem]}</span> <span className="text-muted">of {people}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

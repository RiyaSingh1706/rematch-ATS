import { Panel } from "../../components/Panel.jsx";
import { EXCLUDED_REASONS } from "../../lib/labels.js";

/** Who was left out before scoring, and why. */
export function ExcludedPanel({ run }) {
  const { stats, excludedReasons } = run;
  const reasons = Object.entries(excludedReasons ?? {}).sort((a, b) => b[1] - a[1]);
  return (
    <Panel title="Who we looked at">
      <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 tabular-nums">
        <dt>Everyone in the pool</dt>
        <dd className="text-right">{stats.pool}</dd>
        <dt>Left out</dt>
        <dd className="text-right">{stats.excluded}</dd>
        {reasons.map(([reason, count]) => (
          <div key={reason} className="contents text-muted">
            <dt className="pl-3">{EXCLUDED_REASONS[reason] ?? reason}</dt>
            <dd className="text-right">{count}</dd>
          </div>
        ))}
        <dt>Closest to this role, scored</dt>
        <dd className="text-right">{stats.scored}</dd>
        <dt>Read by AI</dt>
        <dd className="text-right">{stats.readByAi}</dd>
      </dl>
    </Panel>
  );
}

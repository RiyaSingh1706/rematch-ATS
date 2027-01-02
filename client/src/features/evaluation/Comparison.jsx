import { useState } from "react";
import { HorizontalBars } from "../../components/HorizontalBars.jsx";
import { Panel } from "../../components/Panel.jsx";
import { CURRENT, METHODS, METRICS, showNumber } from "./methods.js";

const METRIC_KEYS = Object.keys(METRICS);

/** Every way of ranking next to each other, as a chart for one measure and a table for all of them. */
export function Comparison({ report: { methods, roles } }) {
  const [metric, setMetric] = useState(METRIC_KEYS[0]);
  const chance = roles.reduce((sum, role) => sum + role.chance, 0) / roles.length;
  return (
    <Panel title="Which ranking finds the right people?">
      <div role="group" aria-label="Measure" className="flex flex-wrap gap-1">
        {METRIC_KEYS.map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={metric === key}
            onClick={() => setMetric(key)}
            className={`h-9 rounded-lg px-3 font-medium ${metric === key ? "bg-accent-soft text-accent" : "text-muted hover:bg-hover"}`}
          >
            {METRICS[key].label}
          </button>
        ))}
      </div>
      <p className="mt-2 mb-3 text-muted">
        {METRICS[metric].note} Average of the 5 roles.
        {metric === "precision5" && ` Picking at random would give ${showNumber(chance)}.`}
      </p>
      <HorizontalBars
        title={METRICS[metric].label}
        labelWidth={230}
        max={1}
        format={showNumber}
        rows={methods.map((method) => ({ ...METHODS[method.key], value: method[metric] ?? 0, isMain: method.key === CURRENT }))}
      />
      <div className="mt-5 overflow-x-auto">
        <table className="w-full text-left tabular-nums">
          <thead>
            <tr className="text-xs text-muted">
              <th scope="col" className="py-2 pr-4 font-medium">Way of ranking</th>
              {METRIC_KEYS.map((key) => (
                <th key={key} scope="col" className="py-2 pl-4 text-right font-medium">{METRICS[key].label}</th>
              ))}
              <th scope="col" className="py-2 pl-4 text-right font-medium">Wrong people in the top 10s</th>
            </tr>
          </thead>
          <tbody>
            {methods.map((method) => (
              <tr key={method.key} className="border-t border-line">
                <th scope="row" className={`py-2 pr-4 ${method.key === CURRENT ? "font-semibold" : "font-normal"}`}>
                  {METHODS[method.key].label}
                  <span className="block text-xs font-normal text-muted">{METHODS[method.key].note}</span>
                </th>
                {METRIC_KEYS.map((key) => (
                  <td key={key} className="py-2 pl-4 text-right">{showNumber(method[key])}</td>
                ))}
                <td className="py-2 pl-4 text-right">{method.falsePositives} of {10 * method.roles.length}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 max-w-prose text-muted">
        "Wrong" means grade 0 or 1. When a role has fewer than 10 good people, some of its top 10 has to be wrong, whatever the ranking does.
      </p>
    </Panel>
  );
}

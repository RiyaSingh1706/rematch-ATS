import { useState } from "react";
import { Panel } from "../../components/Panel.jsx";
import { Select } from "../../components/Select.jsx";
import { CURRENT, METHODS, METRICS, showNumber } from "./methods.js";
import { People } from "./People.jsx";

const OPTIONS = Object.fromEntries(Object.entries(METHODS).map(([key, { label }]) => [key, label]));

/** The same numbers for each role, with the names of the people who should not be in the top 10. */
export function RoleResults({ report }) {
  const [methodKey, setMethodKey] = useState(CURRENT);
  const byRole = new Map(report.methods.find(({ key }) => key === methodKey).roles.map((role) => [role.roleKey, role]));
  return (
    <Panel title="Role by role">
      <Select label="Way of ranking" options={OPTIONS} value={methodKey} onChange={setMethodKey} />
      <div className="mt-2 grid">
        {report.roles.map(({ key, title, relevant, lost }) => {
          const result = byRole.get(key);
          return (
            <section key={key} className="border-t border-line py-3 first:border-t-0">
              <h3 className="font-semibold">{title}</h3>
              <dl className="mt-1 flex flex-wrap gap-x-8 gap-y-2 tabular-nums">
                {Object.entries(METRICS).map(([metric, { label }]) => (
                  <div key={metric}>
                    <dt className="text-xs text-muted">{label}</dt>
                    <dd>{showNumber(result[metric])}</dd>
                  </div>
                ))}
                <div>
                  <dt className="text-xs text-muted">Good or great people</dt>
                  <dd>{relevant} of {report.people.length}</dd>
                </div>
              </dl>
              <details className="mt-2">
                <summary className="cursor-pointer text-accent">{result.falsePositives.length} wrong people in the top 10</summary>
                <p className="mt-1"><People ids={result.falsePositives} report={report} /></p>
              </details>
              <p className="mt-1 text-muted">
                {lost === null && "The search step was not tested, because the evaluation people are not in this database."}
                {lost?.length === 0 && "The search step found all good people in the whole pool."}
                {lost?.length > 0 && (
                  <>In the whole pool, the search step loses {lost.length} of them before scoring: <People ids={lost} report={report} />.</>
                )}
              </p>
            </section>
          );
        })}
      </div>
    </Panel>
  );
}

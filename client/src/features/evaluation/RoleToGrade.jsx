import { Panel } from "../../components/Panel.jsx";
import { WORK_MODES } from "../../lib/labels.js";

const LAKH = 100_000;

export function RoleToGrade({ role }) {
  const { title, location, workMode, minYears, maxYears, compMin, compMax, requirements } = role;
  const labels = (kind) => requirements.filter((requirement) => requirement.kind === kind).map(({ label }) => label);
  return (
    <Panel title={title}>
      <p>{location}, {WORK_MODES[workMode].toLowerCase()}</p>
      <p>{minYears} to {maxYears} years, {compMin / LAKH} to {compMax / LAKH} LPA</p>
      {[["Must have", "must"], ["Nice to have", "nice"]].map(([heading, kind]) => (
        <div key={kind} className="mt-3">
          <h3 className="font-semibold">{heading}</h3>
          <ul className="list-disc pl-5 marker:text-muted">
            {labels(kind).map((label) => <li key={label}>{label}</li>)}
          </ul>
        </div>
      ))}
    </Panel>
  );
}

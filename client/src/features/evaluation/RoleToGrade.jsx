import { Panel } from "../../components/Panel.jsx";

export function RoleToGrade({ role }) {
  const { title, minYears, maxYears, requirements } = role;
  return (
    <Panel title={title}>
      <p>{minYears} to {maxYears} years</p>
      {[["Must have", "must"], ["Nice to have", "nice"]].map(([heading, kind]) => (
        <div key={kind} className="mt-3">
          <h3 className="font-semibold">{heading}</h3>
          <ul className="list-disc pl-5 marker:text-muted">
            {requirements.filter((requirement) => requirement.kind === kind).map(({ id, label, explained }) => (
              <li key={id}>
                {label}
                <span className="block text-xs text-muted">{explained}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </Panel>
  );
}

import { Link } from "react-router";
import { HorizontalBars } from "../../components/HorizontalBars.jsx";
import { Panel } from "../../components/Panel.jsx";
import { FUNNEL_STEPS } from "../../lib/labels.js";

const STEPS = Object.entries(FUNNEL_STEPS);
const NOTES = {
  surfaced: "Everyone who was scored for a role, also in earlier matches.",
  shortlisted: "On the shortlist now, or emailed from it.",
  contacted: "The first email has been sent.",
};

/** From found to interested, for all roles together and for each one. */
export function FunnelPanel({ funnel: { total, roles } }) {
  if (!total.surfaced) {
    return (
      <Panel title="From found to interested">
        <p className="text-muted">Publish a role, and the people we find for it are counted here.</p>
      </Panel>
    );
  }
  return (
    <Panel title="From found to interested">
      <HorizontalBars
        title="People in each step"
        rows={STEPS.map(([step, label]) => ({ label, value: total[step], note: NOTES[step] }))}
      />
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left tabular-nums">
          <thead>
            <tr className="text-xs text-muted">
              <th scope="col" className="py-2 pr-4 font-medium">Role</th>
              {STEPS.map(([step, label]) => (
                <th key={step} scope="col" className="py-2 pl-4 text-right font-medium">{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {roles.map((role) => (
              <tr key={role._id} className="border-t border-line">
                <th scope="row" className="py-2 pr-4 font-normal">
                  <Link to={`/roles/${role._id}/matches`} className="font-medium hover:underline">{role.title}</Link>
                  {role.status === "closed" && <span className="text-muted"> (closed)</span>}
                </th>
                {STEPS.map(([step]) => (
                  <td key={step} className="py-2 pl-4 text-right">{role[step]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-muted">
        Somebody who was found for two roles counts twice. "Found" also has people from earlier matches of a role.
      </p>
    </Panel>
  );
}

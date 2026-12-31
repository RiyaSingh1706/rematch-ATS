import { Link } from "react-router";
import { Panel } from "../../components/Panel.jsx";
import { FUNNEL_STEPS } from "../../lib/labels.js";
import { STEP_COLORS } from "./stepColors.js";

const STEPS = Object.entries(FUNNEL_STEPS);
const SHOW = 6;

/** The same steps for each role. Open roles come first. */
export function RolesPanel({ roles }) {
  const sorted = roles.toSorted((a, b) => (b.status === "open") - (a.status === "open"));
  return (
    <Panel title="Your roles">
      {roles.length === 0 ? (
        <p className="text-muted">Publish a role, and the people we find for it are counted here.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left tabular-nums">
            <thead>
              <tr className="text-xs text-muted">
                <th scope="col" className="pb-2 font-medium">Role</th>
                {STEPS.map(([step, label]) => (
                  <th key={step} scope="col" className="pb-2 pl-4 text-right font-medium whitespace-nowrap">
                    <span aria-hidden="true" className={`mr-1.5 inline-block size-2 rounded-full ${STEP_COLORS[step].dot}`} />
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.slice(0, SHOW).map((role) => (
                <tr key={role._id} className="border-t border-line">
                  <th scope="row" className="py-2.5 pr-2 font-normal">
                    <Link to={`/roles/${role._id}/matches`} className="font-medium hover:underline">{role.title}</Link>
                    {role.status === "closed" && <span className="text-muted"> (closed)</span>}
                  </th>
                  {STEPS.map(([step]) => (
                    <td key={step} className={`py-2.5 pl-4 text-right ${role[step] ? "" : "text-muted"}`}>{role[step]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {roles.length > SHOW && <Link to="/roles" className="mt-2 inline-block text-accent underline underline-offset-4">All roles</Link>}
      {roles.length > 0 && <p className="mt-3 text-xs text-muted">Somebody found for two roles counts twice. People from earlier matches count too.</p>}
    </Panel>
  );
}

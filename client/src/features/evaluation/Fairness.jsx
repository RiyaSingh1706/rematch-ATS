import { Panel } from "../../components/Panel.jsx";
import { showPercent } from "./methods.js";

const GROUPS = { city: "City", college: "College", years: "Years of experience" };

/** Who reaches the top 10 compared with everyone, and the test with another name and college. */
export function GroupCheck({ report: { groups, identity } }) {
  return (
    <Panel title="Who reaches the top 10?">
      <p className="max-w-prose">
        {identity.changed === 0
          ? `We gave all ${identity.checked} people another name, email, phone number and college and scored them again. No score changed.`
          : `With another name, email, phone number and college, ${identity.changed} of ${identity.checked} scores changed. That is a bug.`}
      </p>
      <p className="mt-2 max-w-prose text-muted">The tables compare everyone with the top 10s of Rematch.</p>
      <div className="mt-4 grid gap-x-8 gap-y-5 md:grid-cols-2">
        {groups.map(({ by, groups: rows }) => (
          <table key={by} className="w-full self-start text-left tabular-nums">
            <thead>
              <tr className="text-xs text-muted">
                <th scope="col" className="py-1.5 font-medium">{GROUPS[by]}</th>
                <th scope="col" className="py-1.5 text-right font-medium">Everyone</th>
                <th scope="col" className="py-1.5 text-right font-medium">Top 10</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ name, people, everyone, top }) => (
                <tr key={name} className="border-t border-line">
                  <th scope="row" className="py-1.5 font-normal">
                    {name} <span className="text-muted">({people})</span>
                  </th>
                  <td className="py-1.5 text-right">{showPercent(everyone)}</td>
                  <td className="py-1.5 text-right">{showPercent(top)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ))}
      </div>
      <p className="mt-4 max-w-prose text-muted">
        The number of people is in brackets. These groups are small, so a difference can be chance. We can not say that the ranking is fair: city,
        college, career gaps and years can stand in for things we do not store, and those we could not test.
      </p>
    </Panel>
  );
}

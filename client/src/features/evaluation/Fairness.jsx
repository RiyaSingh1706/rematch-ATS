import { Panel } from "../../components/Panel.jsx";
import { STAGES } from "../../lib/labels.js";
import { showPercent } from "./methods.js";
import { People } from "./People.jsx";

const GROUPS = { city: "City", college: "College", years: "Years of experience", stage: "Last stage reached" };

/** What changes in the top 10 when old interviews do not count. */
export function HistoryEffect({ report }) {
  return (
    <Panel title="How much did old interviews change?">
      <p className="max-w-prose text-muted">
        Old interview results can be unfair. In our first idea they were part of the score. This shows who came into the top 10, and who dropped out, without them.
      </p>
      {report.roles.map(({ key, title, noHistory, noOpinion }) => (
        <section key={key} className="mt-3 border-t border-line pt-3">
          <h3 className="font-semibold">{title}</h3>
          {[["Without the interview score", noHistory], ["And unsure if a failed interview was fair", noOpinion]].map(([label, { enters, leaves }]) => (
            <p key={label}>
              <span className="text-muted">{label}: </span>
              {enters.length ? (
                <>in <People ids={enters} report={report} />; out <People ids={leaves} report={report} /></>
              ) : (
                "the same 10 people"
              )}
            </p>
          ))}
        </section>
      ))}
    </Panel>
  );
}

/** Who reaches the top 10 compared with everyone, and the test with another name and college. */
export function GroupCheck({ report: { groups, identity } }) {
  return (
    <Panel title="Who reaches the top 10?">
      <p className="max-w-prose">
        {identity.changed === 0
          ? `We gave all 30 people another name, email, phone number and college and scored them again for each role. None of the ${identity.checked} scores changed.`
          : `With another name, email, phone number and college, ${identity.changed} of ${identity.checked} scores changed. That is a bug.`}
      </p>
      <p className="mt-2 max-w-prose text-muted">The tables show the top 10s of our first idea, with history in the score.</p>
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
                    {by === "stage" ? STAGES[name] : name} <span className="text-muted">({people})</span>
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

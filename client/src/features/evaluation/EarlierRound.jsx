import { Panel } from "../../components/Panel.jsx";
import { formatDateTime } from "../../lib/format.js";
import { CURRENT, METHODS, METRICS, showNumber } from "./methods.js";

const METRIC_KEYS = Object.keys(METRICS);

/** Both rounds next to each other, so the first result does not disappear. */
export function EarlierRound({ earlier, report }) {
  const before = new Map(earlier.methods.map((method) => [method.key, method]));
  return (
    <Panel title="The two rounds of grading">
      <p className="max-w-prose text-muted">
        In round 1 ({formatDateTime(earlier.finishedAt)}) people were graded on skills only. Round 2 also counts years and what happened last
        time. The question was different, so a higher number in round 2 does not mean that the engine got better.
      </p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left tabular-nums">
          <thead className="text-xs text-muted">
            <tr>
              <th scope="col" rowSpan={2} className="py-2 pr-4 align-bottom font-medium">Way of ranking</th>
              {METRIC_KEYS.map((key) => (
                <th key={key} scope="colgroup" colSpan={2} className="pt-2 pl-4 text-right font-medium">{METRICS[key].label}</th>
              ))}
            </tr>
            <tr>
              {METRIC_KEYS.flatMap((key) => [1, 2].map((round) => (
                <th key={key + round} scope="col" className="pb-2 pl-4 text-right font-medium whitespace-nowrap">Round {round}</th>
              )))}
            </tr>
          </thead>
          <tbody>
            {report.methods.map((method) => (
              <tr key={method.key} className="border-t border-line">
                <th scope="row" className={`py-2 pr-4 ${method.key === CURRENT ? "font-semibold" : "font-normal"}`}>{METHODS[method.key].label}</th>
                {METRIC_KEYS.flatMap((key) => [
                  <td key={`${key}1`} className="py-2 pl-4 text-right text-muted">{showNumber(before.get(method.key)?.[key])}</td>,
                  <td key={`${key}2`} className="py-2 pl-4 text-right">{showNumber(method[key])}</td>,
                ])}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

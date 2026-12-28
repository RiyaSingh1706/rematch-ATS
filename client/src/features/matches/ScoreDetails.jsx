import { VERDICTS } from "../../lib/labels.js";
import { explainFit } from "./points.js";

const show = (number) => number.toFixed(1);

function Points({ match, weights }) {
  const { parts, total, factor, isCapped } = explainFit(match, weights);
  return (
    <table className="w-full max-w-md self-start tabular-nums">
      <caption className="mb-1 text-left font-medium">How the score is made</caption>
      <tbody>
        {parts.map(({ part, label, points, outOf }) => (
          <tr key={part}>
            <th scope="row" className="py-0.5 pr-4 text-left font-normal text-muted">{label}</th>
            <td className="py-0.5 text-right">
              {points == null ? <span className="text-muted">not counted, no interview</span> : `${show(points)} of ${show(outOf)}`}
            </td>
          </tr>
        ))}
        <tr className="border-t border-line">
          <th scope="row" className="py-1 pr-4 text-left font-medium">Together</th>
          <td className="py-1 text-right">{show(total)}</td>
        </tr>
        {factor < 1 && (
          <tr>
            <th scope="row" className="py-0.5 pr-4 text-left font-normal text-muted">Because of the old reason</th>
            <td className="py-0.5 text-right">× {factor}</td>
          </tr>
        )}
        <tr>
          <th scope="row" className="py-0.5 pr-4 text-left font-medium">Fit</th>
          <td className="py-0.5 text-right font-medium">{match.fit}</td>
        </tr>
      </tbody>
      {isCapped && (
        <tfoot>
          <tr>
            <td colSpan={2} className="text-muted">Under half of the must-haves are covered, so the fit is 59 at most.</td>
          </tr>
        </tfoot>
      )}
    </table>
  );
}

function Proof({ match, requirements }) {
  const byId = new Map(match.evidence.map((item) => [item.requirementId, item]));
  return (
    <div>
      <p className="mb-1 font-medium">{match.readByAi ? "Proof from the resume" : "Skills found by name"}</p>
      <ul className="grid gap-2">
        {requirements.map(({ id, label, kind }) => {
          const { verdict = "not_evidenced", quote } = byId.get(id) ?? {};
          return (
            <li key={id}>
              <p>
                {label} <span className="text-muted">({kind === "must" ? "must" : "nice"}): {VERDICTS[verdict]}</span>
              </p>
              {quote && <q className="text-muted">{quote}</q>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function ScoreDetails({ match, run }) {
  return (
    <div className="grid gap-6 pt-3 lg:grid-cols-2">
      <Points match={match} weights={run.weights} />
      <Proof match={match} requirements={run.requirements} />
      {match.confidenceReasons.length > 0 && (
        <div className="lg:col-span-2">
          <p className="mb-1 font-medium">Why we are not fully sure</p>
          <ul className="list-disc pl-5 text-muted">
            {match.confidenceReasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-muted lg:col-span-2">
        Past interview results can be unfair. Treat them as a hint, not as the truth.
      </p>
    </div>
  );
}

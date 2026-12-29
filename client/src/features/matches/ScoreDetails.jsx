import { VERDICTS } from "../../lib/labels.js";
import { explainFit } from "./points.js";

const show = (number) => number.toFixed(1);

function Heading({ children }) {
  return <h3 className="mb-1 font-semibold">{children}</h3>;
}

/** Every part of the score, so anyone can add it up by hand. */
export function PointsTable({ match, weights }) {
  const { parts, total, factor, isCapped, fit } = explainFit(match, weights);
  return (
    <section>
      <Heading>How the score is made</Heading>
      <table className="w-full max-w-md tabular-nums">
        <tbody>
          {parts.map(({ part, label, points, outOf }) => (
            <tr key={part}>
              <th scope="row" className="py-0.5 pr-4 text-left font-normal text-muted">{label}</th>
              <td className="py-0.5 text-right">
                {points == null ? (
                  <span className="text-muted">not counted, no interview rating</span>
                ) : (
                  `${show(points)} of ${show(outOf)}`
                )}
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
            <td className="py-0.5 text-right font-medium">{fit}</td>
          </tr>
        </tbody>
      </table>
      {isCapped && (
        <p className="mt-1 text-muted">Under half of the must-haves are covered, so the fit is 59 at most.</p>
      )}
    </section>
  );
}

/** The place of this person with and without old interview results. */
export function HistoryEffect({ match }) {
  const rows = [
    ["With interview history", match.rank, match.fit],
    ["Without interview history", match.withoutPast.rank, match.withoutPast.fit],
  ];
  // The third view is different only for people who failed an interview.
  if (match.withoutOpinion.fit !== match.withoutPast.fit) {
    rows.push(["And unsure if the failed interview was fair", match.withoutOpinion.rank, match.withoutOpinion.fit]);
  }
  return (
    <section>
      <Heading>Does the old interview matter?</Heading>
      <table className="w-full max-w-md tabular-nums">
        <thead>
          <tr className="text-xs text-muted">
            <td />
            <th scope="col" className="text-right font-normal">Rank</th>
            <th scope="col" className="pl-4 text-right font-normal">Fit</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, rank, fit]) => (
            <tr key={label}>
              <th scope="row" className="py-0.5 pr-4 text-left font-normal text-muted">{label}</th>
              <td className="py-0.5 text-right">{rank}</td>
              <td className="py-0.5 pl-4 text-right">{fit}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-1 text-muted">Past interview results can be unfair. Treat them as a hint, not as the truth.</p>
    </section>
  );
}

/** Each thing the role asks for, and the line that proves it. Click a line to see it in the resume. */
export function Proof({ match, requirements, activeQuote, onShow }) {
  const byId = new Map(match.evidence.map((item) => [item.requirementId, item]));
  return (
    <section>
      <Heading>{match.readByAi ? "Proof from the resume" : "Skills found by name"}</Heading>
      <ul className="grid gap-3">
        {requirements.map(({ id, label, kind }) => {
          const { verdict = "not_evidenced", quote } = byId.get(id) ?? {};
          return (
            <li key={id}>
              <p>
                {label} <span className="text-muted">({kind === "must" ? "must" : "nice"}): {VERDICTS[verdict]}</span>
              </p>
              {quote && (
                <button
                  type="button"
                  aria-pressed={quote === activeQuote}
                  title="Show this in the resume"
                  onClick={() => onShow(quote)}
                  className={`mt-0.5 rounded px-1.5 py-0.5 text-left underline decoration-dotted underline-offset-4 ${
                    quote === activeQuote ? "bg-match" : "text-muted hover:bg-hover"
                  }`}
                >
                  <q>{quote}</q>
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

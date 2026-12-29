import { Modal } from "../../components/Modal.jsx";
import { VERDICTS } from "../../lib/labels.js";
import { BlockerBadge, ConfidenceBadge } from "./MatchBadges.jsx";
import { explainFit } from "./points.js";

function Section({ title, span }) {
  return (
    <tr>
      <th scope="colgroup" colSpan={span} className="pt-5 pb-1 text-left font-semibold">
        {title}
      </th>
    </tr>
  );
}

function Row({ label, note, children }) {
  return (
    <tr className="border-t border-line align-top">
      <th scope="row" className="py-2 pr-4 text-left font-normal text-muted">
        {label}
        {note && <span className="block text-xs">{note}</span>}
      </th>
      {children}
    </tr>
  );
}

/** Two or three people next to each other. The best number in a row is bold. */
export function CompareModal({ people, run, weights, onClose }) {
  const details = people.map((match) => explainFit(match, weights));
  const parts = details[0].parts.map(({ part, label }, index) => {
    const values = details.map((detail) => detail.parts[index]);
    return { part, label, values, best: Math.max(...values.map(({ points }) => points ?? 0)) };
  });
  const cell = "py-2 pr-4";
  const verdictOf = (match, id) => match.evidence.find((item) => item.requirementId === id)?.verdict ?? "not_evidenced";

  return (
    <Modal title={`Compare ${people.length} people`} size="wide" onClose={onClose}>
      <div className="overflow-x-auto">
        <table className="mt-3 w-full min-w-[36rem] table-fixed tabular-nums">
          <thead>
            <tr className="align-top">
              <td className="w-44" />
              {people.map(({ _id, candidate }) => (
                <th key={_id} scope="col" className={`${cell} text-left font-semibold`}>
                  {candidate.name}
                  <span className="block font-normal text-muted">{candidate.currentTitle}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <Row label="Fit">
              {people.map(({ _id, fit }) => (
                <td key={_id} className={`${cell} text-2xl font-semibold`}>{fit}</td>
              ))}
            </Row>
            <Row label="Rank">
              {people.map(({ _id, rank }) => (
                <td key={_id} className={cell}>{rank}</td>
              ))}
            </Row>
            <Row label="Rank without interview history">
              {people.map(({ _id, withoutPast }) => (
                <td key={_id} className={cell}>{withoutPast.rank}</td>
              ))}
            </Row>
            <Row label="How sure we are">
              {people.map(({ _id, confidence }) => (
                <td key={_id} className={cell}><ConfidenceBadge level={confidence} /></td>
              ))}
            </Row>
            <Row label="Old reason">
              {people.map(({ _id, blockerCheck }) => (
                <td key={_id} className={cell}>
                  <BlockerBadge status={blockerCheck.status} />
                  <span className="mt-1 block text-muted">{blockerCheck.reason}</span>
                </td>
              ))}
            </Row>
            <Section title="Points" span={people.length + 1} />
            {parts.map(({ part, label, values, best }) => (
              <Row key={part} label={label} note={part === "past" ? "can be unfair" : undefined}>
                {values.map(({ points, outOf }, index) => (
                  <td key={people[index]._id} className={cell}>
                    {points == null ? (
                      <span className="text-muted">no rating</span>
                    ) : (
                      <>
                        <span className={points === best ? "font-semibold" : ""}>{points.toFixed(1)}</span>{" "}
                        <span className="text-muted">of {outOf.toFixed(1)}</span>
                      </>
                    )}
                  </td>
                ))}
              </Row>
            ))}
            <Row label="Because of the old reason">
              {details.map(({ factor }, index) => (
                <td key={people[index]._id} className={cell}>× {factor}</td>
              ))}
            </Row>
            <Section title="What the role asks for" span={people.length + 1} />
            {run.requirements.map(({ id, label, kind }) => (
              <Row key={id} label={label} note={kind === "must" ? "must-have" : "nice to have"}>
                {people.map((match) => {
                  const verdict = verdictOf(match, id);
                  return (
                    <td key={match._id} className={`${cell} ${verdict === "met" ? "font-semibold" : "text-muted"}`}>
                      {VERDICTS[verdict]}
                    </td>
                  );
                })}
              </Row>
            ))}
          </tbody>
        </table>
      </div>
    </Modal>
  );
}

import { useState } from "react";
import { Badge } from "../../components/Badge.jsx";
import { Button } from "../../components/Button.jsx";
import { Panel } from "../../components/Panel.jsx";
import { GRADES } from "../../lib/labels.js";
import { People } from "./People.jsx";

const SHOW_FIRST = 6;

function explain({ kind, scores, missing, onlyListed }) {
  const reasons = [];
  if (missing.length) reasons.push(`Not found: ${missing.join(", ")}.`);
  if (onlyListed.length) reasons.push(`Only listed: ${onlyListed.join(", ")}.`);
  if (!reasons.length) reasons.push("Every must-have was found in their work.");
  if (scores.exp < 1) reasons.push("Their years are outside what the role asks for.");
  if (kind === "missed" && reasons.length === 1 && !missing.length && !onlyListed.length) reasons.push("Others scored even higher.");
  return reasons.join(" ");
}

/** The cases where our score and the person who graded disagreed most. */
export function Mistakes({ report }) {
  const [showAll, setShowAll] = useState(false);
  const { mistakes, roles } = report;
  const titles = new Map(roles.map(({ key, title }) => [key, title]));
  return (
    <Panel title="Where Rematch is wrong">
      <p className="max-w-prose text-muted">
        Good people below place 10, and wrong people in the first 5. The biggest mistakes come first. A name opens what the grader saw.
      </p>
      {mistakes.length === 0 && <p className="mt-3">There are none. With a set this small, that can also be luck.</p>}
      <ul className="mt-2">
        {mistakes.slice(0, showAll ? undefined : SHOW_FIRST).map((mistake) => (
          <li key={mistake.roleKey + mistake.candidateId} className="border-t border-line py-3 first:border-t-0">
            <p className="flex flex-wrap items-center gap-2">
              <span className="font-semibold"><People ids={[mistake.candidateId]} report={report} /></span>
              <span className="text-muted">for {titles.get(mistake.roleKey)}</span>
              <Badge tone={mistake.kind === "missed" ? "warn" : "danger"}>{mistake.kind === "missed" ? "Too low" : "Too high"}</Badge>
            </p>
            <p className="tabular-nums">
              You said {mistake.grade} ({GRADES[mistake.grade].toLowerCase()}). Rematch put them on place {mistake.rank} with a fit of {mistake.fit}.
            </p>
            <p className="max-w-prose text-muted">{explain(mistake)}</p>
          </li>
        ))}
      </ul>
      {mistakes.length > SHOW_FIRST && (
        <Button onClick={() => setShowAll(!showAll)}>{showAll ? "Show fewer" : `Show all ${mistakes.length}`}</Button>
      )}
    </Panel>
  );
}

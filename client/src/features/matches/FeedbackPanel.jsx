import { Link } from "react-router";
import { Button } from "../../components/Button.jsx";
import { Panel } from "../../components/Panel.jsx";
import { DISMISS_REASONS } from "../../lib/labels.js";
import { useFeedback } from "./queries.js";

const WEIGHT_NAMES = { exp: "years of experience", must: "must-have skills" };

function adviceText({ type, ...advice }) {
  if (type === "weight") return `Let ${WEIGHT_NAMES[advice.part]} count for ${Math.round(advice.to * 100)}%.`;
  if (type === "requirement") {
    return advice.change === "make_must"
      ? `Make "${advice.label}" a must-have. Most of them do not show it.`
      : `Make "${advice.label}" more important. Most of them do not show it.`;
  }
  const { limit, current, from, to } = advice;
  const years = from === to ? `about ${from}` : `about ${from} to ${to}`;
  const name = limit === "maxYears" ? "most years" : "fewest years";
  return current == null
    ? `This role does not say the ${name} it asks for. These people have ${years}.`
    : `Check the ${name} this role asks for. It says ${current}, and these people have ${years}.`;
}

/** What the dismissals have in common. It gives advice, and the recruiter decides what to do with it. */
export function FeedbackPanel({ run, onTryWeight, isLocked }) {
  const { data } = useFeedback(run);
  const reasons = Object.entries(data?.reasons ?? {}).sort((a, b) => b[1] - a[1]);
  if (!reasons.length) return null; // nobody was dismissed, so there is nothing to learn yet

  const { suggestion } = data;
  return (
    <Panel title="Why you said no">
      <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 tabular-nums">
        {reasons.map(([reason, count]) => (
          <div key={reason} className="contents">
            <dt>{DISMISS_REASONS[reason]}</dt>
            <dd className="text-right">{count}</dd>
          </div>
        ))}
      </dl>
      {suggestion && (
        <div className="mt-3 border-t border-line pt-3">
          <p className="font-medium">An idea</p>
          <p className="mt-1">{adviceText(suggestion)}</p>
          <div className="mt-2">
            {suggestion.type === "weight" ? (
              <Button disabled={isLocked} onClick={() => onTryWeight(suggestion.part, Math.round(suggestion.to * 100))}>
                Try it
              </Button>
            ) : (
              <Link to={`/roles/${run.roleId}`} className="text-accent underline underline-offset-4">
                Open the role
              </Link>
            )}
          </div>
        </div>
      )}
    </Panel>
  );
}

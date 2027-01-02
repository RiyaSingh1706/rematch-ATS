import { formatMonth } from "../../lib/format.js";
import { BLOCKERS, STAGES } from "../../lib/labels.js";
import { BlockerBadge } from "./MatchBadges.jsx";

function describe({ jobTitle, appliedAt, stageReached, rating }) {
  const interview = rating ? `, rated ${rating} of 5` : "";
  return `${jobTitle}, ${formatMonth(appliedAt)}. Got to: ${STAGES[stageReached].toLowerCase()}${interview}.`;
}

/** What happened last time, and if it makes sense to contact them now. It stands beside the score and never changes it. */
export function LastTime({ match: { application, blockerCheck } }) {
  return (
    <div className="grid max-w-prose gap-1">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <BlockerBadge status={blockerCheck.status} />
        <span>{application?.blocker ? BLOCKERS[application.blocker.type] : "No old reason"}</span>
      </p>
      <p>{blockerCheck.reason}</p>
      {application && <p className="text-muted">{describe(application)}</p>}
    </div>
  );
}

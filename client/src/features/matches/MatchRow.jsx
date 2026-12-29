import { BLOCKERS } from "../../lib/labels.js";
import { DecisionButtons } from "./DecisionButtons.jsx";
import { BlockerBadge, ConfidenceBadge, DecisionBadge } from "./MatchBadges.jsx";
import { explainFit } from "./points.js";

function Moved({ from, to }) {
  if (from === to) return null;
  return (
    <span className={`block text-xs whitespace-nowrap ${to < from ? "font-medium text-accent" : "text-muted"}`}>
      {to < from ? `up ${from - to}` : `down ${to - from}`}
    </span>
  );
}

function Points({ match, weights }) {
  const { parts, factor } = explainFit(match, weights);
  const [must, nice, exp, sem, past] = parts;
  const skills = { points: must.points + nice.points, outOf: must.outOf + nice.outOf };
  const cells = [["Skills", skills], ["Experience", exp], ["Similar work", sem], ["Last time", past]];

  return (
    <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-2 tabular-nums">
      {cells.map(([label, { points, outOf }]) => (
        <div key={label}>
          <dt className="text-xs text-muted">{label}</dt>
          <dd>
            {points == null ? (
              <span className="text-muted">no rating</span>
            ) : (
              <>
                {points.toFixed(1)} <span className="text-muted">of {Math.round(outOf)}</span>
              </>
            )}
          </dd>
        </div>
      ))}
      {factor < 1 && (
        <div>
          <dt className="text-xs text-muted">Old reason</dt>
          <dd>× {factor}</dd>
        </div>
      )}
      <div>
        <dt className="text-xs text-muted">Without interview history</dt>
        <dd>
          {match.withoutPast.rank === match.rank ? "same rank" : `rank ${match.withoutPast.rank} instead of ${match.rank}`}
        </dd>
      </div>
    </dl>
  );
}

/** One person in the ranking. The whole row can get the focus, so the keyboard shortcuts work on it. */
export function MatchRow({ match, weights, savedRank, isSelected, onSelect, onOpen, actions }) {
  const { _id, candidate, application, blockerCheck, confidence, fit, rank, yearsNow, decision } = match;
  const facts = [candidate.currentTitle, candidate.location, yearsNow != null && `about ${yearsNow} years`];

  return (
    <li
      data-match={_id}
      tabIndex={0}
      aria-label={`Rank ${rank}, ${candidate.name}, fit ${fit}`}
      className={`grid grid-cols-[1.25rem_2.75rem_minmax(0,1fr)_auto] gap-x-2 border-t border-line px-4 py-4 first:rounded-t-xl first:border-t-0 last:rounded-b-xl focus-visible:-outline-offset-2 ${isSelected ? "bg-accent-soft/50" : ""}`}
    >
      <input
        type="checkbox"
        aria-label={`Select ${candidate.name}`}
        checked={isSelected}
        onChange={() => onSelect(_id)}
        className="mt-1 size-4 accent-accent"
      />
      <div className="pt-px text-center text-muted tabular-nums">
        {rank}
        <Moved from={savedRank} to={rank} />
      </div>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <button
            type="button"
            onClick={() => onOpen(_id)}
            className={`text-left font-medium hover:underline ${decision === "dismissed" ? "text-muted" : ""}`}
          >
            {candidate.name}
          </button>
          <DecisionBadge match={match} />
        </div>
        <p className="text-muted">{facts.filter(Boolean).join(", ")}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span>{application?.blocker ? BLOCKERS[application.blocker.type] : "No old reason"}</span>
          <BlockerBadge status={blockerCheck.status} />
        </div>
        <p className="max-w-prose text-muted">{blockerCheck.reason}</p>
        <Points match={match} weights={weights} />
      </div>
      <div className="text-right">
        <p className="text-2xl font-semibold tabular-nums">
          <span className="sr-only">Fit </span>
          {fit}
        </p>
        <ConfidenceBadge level={confidence} />
      </div>
      <div className="col-start-3 -col-end-1 mt-3 flex flex-wrap items-center gap-2">
        <DecisionButtons match={match} actions={actions} />
        <button
          type="button"
          aria-label={`Why this score for ${candidate.name}?`}
          onClick={() => onOpen(_id)}
          className="px-1 text-accent underline underline-offset-4"
        >
          Why this score?
        </button>
      </div>
    </li>
  );
}

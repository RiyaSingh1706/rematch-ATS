import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { Badge } from "../../components/Badge.jsx";
import { BLOCKERS, BLOCKER_CHECKS, CONFIDENCE } from "../../lib/labels.js";
import { ScoreDetails } from "./ScoreDetails.jsx";

const CHECK_TONES = { resolved: "accent", uncertain: "warn", still_applies: "danger" };
const CONFIDENCE_TONES = { high: "accent", medium: "neutral", low: "warn" };

// The most important requirement that this person can prove.
function findTopProof({ evidence }, requirements) {
  const strength = ({ kind, weight }) => (kind === "must" ? 10 : 0) + weight;
  const proven = new Map(evidence.filter((item) => item.verdict === "met" && item.quote).map((item) => [item.requirementId, item]));
  const best = requirements.filter(({ id }) => proven.has(id)).sort((a, b) => strength(b) - strength(a))[0];
  return best && { label: best.label, quote: proven.get(best.id).quote };
}

function MatchItem({ match, run }) {
  const [isOpen, setIsOpen] = useState(false);
  const { candidate, application, blockerCheck, confidence, fit, rank, yearsNow } = match;
  const proof = findTopProof(match, run.requirements);
  const facts = [candidate.currentTitle, candidate.location, yearsNow != null && `about ${yearsNow} years`];
  const oldReason = application?.blocker ? BLOCKERS[application.blocker.type] : "No old reason";

  return (
    <li className="border-t border-line px-4 py-4 first:border-t-0">
      <div className="grid grid-cols-[2rem_minmax(0,1fr)_auto] gap-x-3">
        <span className="pt-0.5 text-muted tabular-nums">{rank}</span>
        <div className="min-w-0">
          <Link to={`/candidates/${candidate._id}`} className="font-medium hover:underline">
            {candidate.name}
          </Link>
          <p className="text-muted">{facts.filter(Boolean).join(", ")}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>{oldReason}</span>
            <Badge tone={CHECK_TONES[blockerCheck.status]}>{BLOCKER_CHECKS[blockerCheck.status]}</Badge>
          </div>
          <p className="max-w-prose text-muted">{blockerCheck.reason}</p>
          {proof && (
            <p className="mt-2 max-w-prose">
              {proof.label}: <q className="text-muted">{proof.quote}</q>
            </p>
          )}
          <button
            type="button"
            aria-expanded={isOpen}
            onClick={() => setIsOpen(!isOpen)}
            className="mt-2 inline-flex items-center gap-1 text-accent underline underline-offset-4"
          >
            {isOpen ? "Hide the details" : "Why this score?"}
            <ChevronDown size={14} aria-hidden="true" className={isOpen ? "rotate-180" : ""} />
          </button>
        </div>
        <div className="text-right">
          <p className="text-2xl font-semibold tabular-nums">
            <span className="sr-only">Fit </span>
            {fit}
          </p>
          <Badge tone={CONFIDENCE_TONES[confidence]}>{CONFIDENCE[confidence]}</Badge>
        </div>
      </div>
      {isOpen && (
        <div className="mt-3 border-t border-line sm:ml-11">
          <ScoreDetails match={match} run={run} />
        </div>
      )}
    </li>
  );
}

export function MatchList({ title, message, matches, run }) {
  if (!matches.length) return null;
  return (
    <section>
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="mb-2 text-muted">{message}</p>
      <ol className="rounded-xl border border-line bg-surface">
        {matches.map((match) => (
          <MatchItem key={match._id} match={match} run={run} />
        ))}
      </ol>
    </section>
  );
}

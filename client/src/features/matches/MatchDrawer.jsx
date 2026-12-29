import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, useState } from "react";
import { Link } from "react-router";
import { Button } from "../../components/Button.jsx";
import { Modal } from "../../components/Modal.jsx";
import { ErrorState, Skeleton } from "../../components/States.jsx";
import { formatMonth } from "../../lib/format.js";
import { BLOCKERS, OUTCOMES, STAGES } from "../../lib/labels.js";
import { hasQuote } from "../../lib/textPattern.js";
import { useCandidate } from "../candidates/queries.js";
import { ResumeText } from "../review/ResumeText.jsx";
import { DecisionButtons } from "./DecisionButtons.jsx";
import { BlockerBadge, ConfidenceBadge, DecisionBadge } from "./MatchBadges.jsx";
import { HistoryEffect, PointsTable, Proof } from "./ScoreDetails.jsx";

function Resume({ candidate, quote }) {
  const text = candidate.data?.resume?.rawText;
  if (candidate.data) {
    if (!text) return <p className="text-muted">There is no resume for this person, only the details from the import.</p>;
    return (
      <>
        {quote && !hasQuote(text, quote) && (
          <p role="status" className="mb-2 rounded-lg bg-warn-soft px-3 py-2 text-warn">
            This line comes from the checked profile. It is not word for word in the resume.
          </p>
        )}
        <ResumeText text={text} quote={quote} />
      </>
    );
  }
  if (candidate.isPending) return <Skeleton className="h-96 rounded-xl" />;
  return <ErrorState title="The resume could not be loaded" error={candidate.error} onRetry={() => candidate.refetch()} />;
}

function History({ applications }) {
  if (!applications?.length) return null;
  return (
    <section>
      <h3 className="mb-1 font-semibold">Applied before</h3>
      <ul className="grid gap-3">
        {applications.map(({ _id, jobTitle, appliedAt, stageReached, outcome, rating, blocker, notes }) => (
          <li key={_id}>
            <p>
              {jobTitle}, {formatMonth(appliedAt)}
            </p>
            <p className="text-muted">
              {[STAGES[stageReached], OUTCOMES[outcome], blocker && BLOCKERS[blocker.type], rating && `rated ${rating} of 5`]
                .filter(Boolean)
                .join(", ")}
            </p>
            {notes && <p className="max-w-prose whitespace-pre-line text-muted">{notes}</p>}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-muted">Interviewers can be unfair, so read their notes with care.</p>
    </section>
  );
}

/** Everything about one match: why now, the score, the proof in the resume, and the history. */
export function MatchDrawer({ match, run, weights, actions, onPrevious, onNext, onClose }) {
  const { candidate, application, blockerCheck, confidence, confidenceReasons, fit, rank, yearsNow } = match;
  const details = useCandidate(candidate._id);
  const [quote, setQuote] = useState(null);
  const resume = useRef(null);
  const facts = [candidate.currentTitle, candidate.location, yearsNow != null && `about ${yearsNow} years (estimated)`];

  function showQuote(text) {
    setQuote(text);
    resume.current.scrollIntoView({ block: "nearest", behavior: "smooth" }); // on a phone the resume is further down
  }

  return (
    <Modal title={candidate.name} size="large" onClose={onClose}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-muted">{facts.filter(Boolean).join(", ")}</p>
          <p className="mt-2 flex flex-wrap items-center gap-2">
            <span className="font-medium tabular-nums">
              Rank {rank}, fit {fit}
            </span>
            <ConfidenceBadge level={confidence} />
            <DecisionBadge match={match} />
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DecisionButtons match={match} actions={actions} />
          <Button aria-label="Previous person" disabled={!onPrevious} onClick={onPrevious}>
            <ChevronLeft size={16} aria-hidden="true" />
          </Button>
          <Button aria-label="Next person" disabled={!onNext} onClick={onNext}>
            <ChevronRight size={16} aria-hidden="true" />
          </Button>
        </div>
      </div>
      {actions.error && (
        <p role="alert" className="mt-2 text-danger">
          Not saved. {actions.error.message}
        </p>
      )}
      <div className="mt-5 grid items-start gap-6 border-t border-line pt-5 lg:grid-cols-2">
        <div className="grid min-w-0 gap-6">
          <section>
            <h3 className="mb-1 font-semibold">Why now</h3>
            <p className="flex flex-wrap items-center gap-2">
              {application?.blocker ? BLOCKERS[application.blocker.type] : "No old reason"}
              <BlockerBadge status={blockerCheck.status} />
            </p>
            <p className="mt-1 max-w-prose text-muted">{blockerCheck.reason}</p>
          </section>
          <PointsTable match={match} weights={weights} />
          <HistoryEffect match={match} />
          <Proof match={match} requirements={run.requirements} activeQuote={quote} onShow={showQuote} />
          {confidenceReasons.length > 0 && (
            <section>
              <h3 className="mb-1 font-semibold">Why we are not fully sure</h3>
              <ul className="list-disc pl-5 text-muted">
                {confidenceReasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            </section>
          )}
          <History applications={details.data?.applications} />
          <Link to={`/candidates/${candidate._id}`} className="text-accent underline underline-offset-4">
            Open the full profile
          </Link>
        </div>
        <div ref={resume} className="min-w-0 lg:sticky lg:top-0 lg:[&>section]:max-h-[calc(100dvh-5rem)]">
          <Resume candidate={details} quote={quote} />
        </div>
      </div>
    </Modal>
  );
}

import { Check, Mail, Undo2, X } from "lucide-react";
import { Button } from "../../components/Button.jsx";

/** Shortlist or dismiss someone, or take that back. Shortlisted people can get an email. */
export function DecisionButtons({ match, actions }) {
  const { candidate, decision } = match;
  if (decision !== "new") {
    return (
      <>
        {decision === "shortlisted" && (
          <Button aria-label={`Emails for ${candidate.name}`} onClick={() => actions.writeEmails([match])}>
            <Mail size={14} aria-hidden="true" />
            Emails
          </Button>
        )}
        <Button aria-label={`Undo for ${candidate.name}`} disabled={actions.isBusy} onClick={() => actions.undo([match])}>
          <Undo2 size={14} aria-hidden="true" />
          Undo
        </Button>
      </>
    );
  }
  return (
    <>
      <Button
        aria-label={`Shortlist ${candidate.name}`}
        disabled={actions.isBusy}
        onClick={() => actions.shortlist([match])}
      >
        <Check size={14} aria-hidden="true" />
        Shortlist
      </Button>
      <Button aria-label={`Dismiss ${candidate.name}`} disabled={actions.isBusy} onClick={() => actions.askReason([match])}>
        <X size={14} aria-hidden="true" />
        Dismiss
      </Button>
    </>
  );
}

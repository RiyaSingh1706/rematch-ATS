import { Button } from "../../components/Button.jsx";
import { MOST_AT_ONCE } from "../outreach/queries.js";

const MOST_TO_COMPARE = 3;

/** What you can do with the selected people. It stays at the bottom of the window. */
export function SelectionBar({ people, actions, onCompare, onClear }) {
  if (!people.length) return null;
  const undecided = people.filter(({ decision }) => decision === "new");
  const shortlisted = people.filter(({ decision }) => decision === "shortlisted");
  const canWrite = shortlisted.length > 0 && shortlisted.length <= MOST_AT_ONCE;
  const canCompare = people.length >= 2 && people.length <= MOST_TO_COMPARE;

  return (
    <div
      role="group"
      aria-label="Selected people"
      className="sticky bottom-4 z-10 flex flex-wrap items-center gap-2 rounded-xl border border-control bg-surface px-4 py-3 shadow-lg"
    >
      <p className="mr-auto font-medium tabular-nums">{people.length} selected</p>
      <Button variant="primary" disabled={!undecided.length || actions.isBusy} onClick={() => actions.shortlist(undecided)}>
        Shortlist
      </Button>
      <Button disabled={!undecided.length || actions.isBusy} onClick={() => actions.askReason(undecided)}>
        Dismiss
      </Button>
      <Button
        disabled={!canWrite}
        title={canWrite ? undefined : `Select 1 to ${MOST_AT_ONCE} shortlisted people`}
        onClick={() => actions.writeEmails(shortlisted)}
      >
        Write emails{shortlisted.length > 0 && ` (${shortlisted.length})`}
      </Button>
      <Button disabled={!canCompare} title={canCompare ? undefined : "Select 2 or 3 people"} onClick={onCompare}>
        {canCompare ? "Compare" : "Compare (select 2 or 3)"}
      </Button>
      <Button onClick={onClear}>Clear</Button>
    </div>
  );
}

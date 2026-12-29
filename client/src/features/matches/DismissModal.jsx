import { Button } from "../../components/Button.jsx";
import { Modal } from "../../components/Modal.jsx";
import { DISMISS_REASONS } from "../../lib/labels.js";

/** One click on a reason dismisses the person. The reasons help us give advice about this role. */
export function DismissModal({ matches, onChoose, onClose }) {
  const who = matches.length === 1 ? matches[0].candidate.name : `these ${matches.length} people`;
  return (
    <Modal title={`Why not ${who}?`} onClose={onClose}>
      <p className="mt-1 text-muted">This is only for this role. You can undo it at any time.</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {Object.entries(DISMISS_REASONS).map(([reason, label]) => (
          <Button key={reason} onClick={() => onChoose(reason)}>
            {label}
          </Button>
        ))}
      </div>
      <button type="button" onClick={onClose} className="mt-4 text-accent underline underline-offset-4">
        Cancel
      </button>
    </Modal>
  );
}

import { Button } from "../../components/Button.jsx";
import { Modal } from "../../components/Modal.jsx";

/** Asks first, because the text on the screen is lost. */
export function RewriteModal({ isApproved, onConfirm, onClose }) {
  return (
    <Modal title="Write this email again?" onClose={onClose}>
      <p className="mt-1 text-muted">
        AI writes a new text, and the one you see now is lost.
        {isApproved && " You will have to approve the new one."}
      </p>
      <div className="mt-5 flex justify-end gap-2">
        <Button onClick={onClose}>Keep this one</Button>
        <Button variant="primary" onClick={onConfirm}>
          Write again
        </Button>
      </div>
    </Modal>
  );
}

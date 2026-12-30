import { useState } from "react";
import { useNavigate } from "react-router";
import { Button } from "../../components/Button.jsx";
import { Modal } from "../../components/Modal.jsx";
import { Select } from "../../components/Select.jsx";
import { TONES } from "../../lib/labels.js";
import { useStartOutreach } from "./queries.js";

/** Starts the emails for one or more shortlisted people, then opens them. */
export function WriteEmailsModal({ matches, onClose }) {
  const [tone, setTone] = useState("warm");
  const start = useStartOutreach();
  const navigate = useNavigate();
  const isOne = matches.length === 1;
  const who = isOne ? matches[0].candidate.name : `${matches.length} people`;

  function write() {
    start.mutate(
      { matchIds: matches.map(({ _id }) => _id), tone },
      {
        onSuccess: ({ items, skipped }) =>
          isOne
            ? navigate(`/outreach/${items[0]._id}`)
            : navigate(`/outreach?role=${matches[0].roleId}`, { state: { skipped } }),
      },
    );
  }

  return (
    <Modal title={`Emails for ${who}`} onClose={onClose}>
      <p className="mt-1 text-muted">
        AI writes a first email and two follow-ups{isOne ? "" : " for each person"}. Nothing is sent before you approve it.
        {isOne ? " If there are emails already, they open." : " Anyone who has emails already keeps them."}
      </p>
      <div className="mt-4 flex items-center gap-3">
        <span className="font-medium">Tone</span>
        <Select label="Tone" options={TONES} value={tone} onChange={setTone} />
      </div>
      {start.isError && (
        <p role="alert" className="mt-3 text-danger">
          {start.error.message}
        </p>
      )}
      <div className="mt-5 flex justify-end gap-2">
        <Button onClick={onClose} disabled={start.isPending}>
          Cancel
        </Button>
        <Button variant="primary" onClick={write} disabled={start.isPending}>
          {isOne ? "Continue" : "Write emails"}
        </Button>
      </div>
    </Modal>
  );
}

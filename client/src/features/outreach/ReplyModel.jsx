import { useState } from "react";
import { Button } from "../../components/Button.jsx";
import { TextArea, TextField } from "../../components/Field.jsx";
import { Modal } from "../../components/Modal.jsx";
import { REPLIES } from "../../lib/labels.js";
import { useReply } from "./queries.js";

const DAY = 86_400_000;
const toInput = (date) => new Date(date).toISOString().slice(0, 10);

const MEANING = {
  interested: "The follow-ups stop, and you take it from here.",
  not_now: "The follow-ups stop. Until the day you choose, this person is left out of every match.",
  declined: "The follow-ups for this role stop.",
};

/** Saves an answer that arrived by email. The app does not read the inbox itself. */
export function ReplyModal({ id, reply, onClose }) {
  const [status, setStatus] = useState(reply?.status ?? "interested");
  const [returnAt, setReturnAt] = useState(toInput(reply?.returnAt ?? Date.now() + 90 * DAY));
  const [note, setNote] = useState(reply?.note ?? "");
  const save = useReply(id);

  function submit(event) {
    event.preventDefault();
    save.mutate({ status, note, ...(status === "not_now" && { returnAt }) }, { onSuccess: onClose });
  }

  return (
    <Modal title="What did they answer?" onClose={onClose}>
      <form onSubmit={submit} className="mt-3 grid gap-4">
        <fieldset className="grid gap-2">
          <legend className="sr-only">Answer</legend>
          {Object.entries(REPLIES).map(([value, label]) => (
            <label key={value} className="flex items-center gap-2.5">
              <input
                type="radio"
                name="reply"
                value={value}
                checked={status === value}
                onChange={() => setStatus(value)}
                className="size-4 accent-accent"
              />
              {label}
            </label>
          ))}
        </fieldset>
        <p className="text-muted">{MEANING[status]}</p>
        {status === "not_now" && (
          <TextField label="Ask again after" type="date" required min={toInput(Date.now() + DAY)} value={returnAt} onChange={setReturnAt} />
        )}
        <TextArea label="Note (optional)" maxLength={500} value={note} onChange={setNote} />
        {save.isError && (
          <p role="alert" className="text-danger">
            Not saved. {save.error.message}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button onClick={onClose} disabled={save.isPending}>
            Close
          </Button>
          <Button type="submit" variant="primary" disabled={save.isPending}>
            Save reply
          </Button>
        </div>
      </form>
    </Modal>
  );
}

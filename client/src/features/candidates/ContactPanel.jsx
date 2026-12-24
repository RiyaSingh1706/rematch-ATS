import { useState } from "react";
import { Badge } from "../../components/Badge.jsx";
import { Button } from "../../components/Button.jsx";
import { TextField } from "../../components/Field.jsx";
import { Modal } from "../../components/Modal.jsx";
import { Panel } from "../../components/Panel.jsx";
import { formatDate } from "../../lib/format.js";
import { contactStatus, summariseHistory } from "./contactStatus.js";
import { useUpdateCandidate } from "./queries.js";

const CONSENT = { granted: "Given", unknown: "Not recorded", withdrawn: "Withdrawn" };

function Detail({ label, children }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="break-words">{children}</dd>
    </div>
  );
}

function DoNotContactModal({ candidate, onClose }) {
  const [reason, setReason] = useState("");
  const mutation = useUpdateCandidate(candidate._id);
  const isBlocking = !candidate.doNotContact;

  function save(event) {
    event.preventDefault();
    const changes = isBlocking
      ? { doNotContact: true, ...(reason.trim() && { doNotContactReason: reason }) }
      : { doNotContact: false };
    mutation.mutate(changes, { onSuccess: onClose });
  }

  return (
    <Modal title={isBlocking ? `Stop contacting ${candidate.name}?` : `Allow contact with ${candidate.name}?`} onClose={onClose}>
      <form onSubmit={save} className="mt-2 grid gap-4">
        <p className="text-muted">
          {isBlocking
            ? "They will be left out of every match and no messages can be sent to them."
            : "Only do this if they told you they want to hear from you again. They can then appear in matches."}
        </p>
        {isBlocking && (
          <TextField
            label="Reason (optional)"
            placeholder="For example: asked us by email"
            maxLength={300}
            value={reason}
            onChange={setReason}
          />
        )}
        {mutation.isError && (
          <p role="alert" className="text-danger">
            Not saved. {mutation.error.message}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button onClick={onClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={mutation.isPending}>
            {isBlocking ? "Stop contact" : "Allow contact"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function ContactPanel({ candidate }) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { email, phone, consent, lastContactedAt, doNotContact, doNotContactReason } = candidate;
  const status = contactStatus({ ...candidate, ...summariseHistory(candidate.applications) });

  return (
    <Panel title="Contact">
      <Badge tone={status.tone}>{status.label}</Badge>
      {doNotContact && doNotContactReason && <p className="mt-2">{doNotContactReason}</p>}
      <dl className="mt-3 grid gap-3">
        <Detail label="Email">{email}</Detail>
        {phone && <Detail label="Phone">{phone}</Detail>}
        <Detail label="Permission to contact">
          {CONSENT[consent?.status] ?? CONSENT.unknown}
          {consent?.expiresAt && `, until ${formatDate(consent.expiresAt)}`}
        </Detail>
        <Detail label="Last contacted">{formatDate(lastContactedAt) || "Not recorded"}</Detail>
      </dl>
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-4">
        <span id="do-not-contact" className="font-medium">
          Do not contact
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={doNotContact}
          aria-labelledby="do-not-contact"
          onClick={() => setIsModalOpen(true)}
          className={`h-6 w-11 rounded-full border p-0.5 ${
            doNotContact ? "border-danger bg-danger-soft" : "border-control bg-surface"
          }`}
        >
          <span
            className={`block size-4.5 rounded-full transition-transform duration-200 motion-reduce:transition-none ${
              doNotContact ? "translate-x-5 bg-danger" : "bg-control"
            }`}
          />
        </button>
      </div>
      {isModalOpen && <DoNotContactModal candidate={candidate} onClose={() => setIsModalOpen(false)} />}
    </Panel>
  );
}

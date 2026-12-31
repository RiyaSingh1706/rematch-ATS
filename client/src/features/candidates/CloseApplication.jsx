import { useState } from "react";
import { Button } from "../../components/Button.jsx";
import { TextField } from "../../components/Field.jsx";
import { Modal } from "../../components/Modal.jsx";
import { Select } from "../../components/Select.jsx";
import { BLOCKERS, OUTCOMES, STAGES } from "../../lib/labels.js";
import { useUpdateApplication } from "./queries.js";

// Every outcome except "in progress".
const { active: _, ...ENDINGS } = OUTCOMES;

function Choice({ label, ...props }) {
  return (
    <div className="grid gap-1">
      <span className="font-medium">{label}</span>
      <Select label={label} {...props} />
    </div>
  );
}

function CloseForm({ application, onClose }) {
  const [outcome, setOutcome] = useState("");
  const [stageReached, setStageReached] = useState(application.stageReached);
  const [type, setType] = useState("");
  const [skill, setSkill] = useState("");
  const mutation = useUpdateApplication(application);

  const needsReason = outcome !== "hired";
  const needsSkill = needsReason && type === "skill_gap";
  const isReady = outcome && (!needsReason || type) && (!needsSkill || skill.trim());

  function save(event) {
    event.preventDefault();
    const blocker = { type, ...(needsSkill && { skill }) };
    mutation.mutate({ outcome, stageReached, ...(needsReason && { blocker }) }, { onSuccess: onClose });
  }

  return (
    <Modal title={`Close the application for ${application.jobTitle}`} onClose={onClose}>
      <form onSubmit={save} className="mt-4 grid gap-4">
        <Choice label="How did it end?" placeholder="Choose one" options={ENDINGS} value={outcome} onChange={setOutcome} />
        <Choice label="How far did they get?" options={STAGES} value={stageReached} onChange={setStageReached} />
        {needsReason && (
          <Choice label="Why were they not hired?" placeholder="Choose a reason" options={BLOCKERS} value={type} onChange={setType} />
        )}
        {needsSkill && <TextField label="Which skill was missing?" maxLength={80} value={skill} onChange={setSkill} />}
        <p className="text-muted">
          {needsReason ? "After this, Rematch looks if another open role fits them." : "People we hired are left out of every match."}
        </p>
        {mutation.isError && <p role="alert" className="text-danger">Not saved. {mutation.error.message}</p>}
        <div className="flex gap-2">
          <Button type="submit" variant="primary" disabled={!isReady || mutation.isPending}>
            {mutation.isPending ? "Saving" : "Close application"}
          </Button>
          <Button onClick={onClose} disabled={mutation.isPending}>Cancel</Button>
        </div>
      </form>
    </Modal>
  );
}

/** Ends an application that is still in progress. */
export function CloseApplication({ application }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="mt-3">
      <Button onClick={() => setIsOpen(true)}>Close this application</Button>
      {isOpen && <CloseForm application={application} onClose={() => setIsOpen(false)} />}
    </div>
  );
}

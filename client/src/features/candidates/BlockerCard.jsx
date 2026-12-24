import { Check, Pencil } from "lucide-react";
import { useState } from "react";
import { Badge } from "../../components/Badge.jsx";
import { Button } from "../../components/Button.jsx";
import { TextArea, TextField } from "../../components/Field.jsx";
import { Select } from "../../components/Select.jsx";
import { BLOCKERS } from "../../lib/labels.js";
import { useUpdateApplication } from "./queries.js";

function BlockerForm({ blocker, mutation, onDone }) {
  const [type, setType] = useState(blocker?.type ?? "");
  const [detail, setDetail] = useState(blocker?.detail ?? "");
  const [skill, setSkill] = useState(blocker?.skill ?? "");
  const needsSkill = type === "skill_gap";
  const isReady = type !== "" && (!needsSkill || skill.trim() !== "");

  function save(event) {
    event.preventDefault();
    const changed = { type, detail, ...(needsSkill && { skill }) };
    mutation.mutate({ blocker: changed }, { onSuccess: onDone });
  }

  return (
    <form onSubmit={save} className="grid gap-3">
      <div className="grid gap-1">
        <span className="font-medium">Why they were not hired</span>
        <Select
          label="Why they were not hired"
          placeholder="Choose a reason"
          options={BLOCKERS}
          value={type}
          onChange={setType}
        />
      </div>
      {needsSkill && (
        <TextField label="Which skill was missing?" maxLength={80} value={skill} onChange={setSkill} />
      )}
      <TextArea label="What happened" maxLength={500} value={detail} onChange={setDetail} />
      <div className="flex gap-2">
        <Button type="submit" variant="primary" disabled={!isReady || mutation.isPending}>
          {mutation.isPending ? "Saving" : "Save"}
        </Button>
        <Button onClick={onDone} disabled={mutation.isPending}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function BlockerSummary({ blocker, mutation, onEdit }) {
  return (
    <>
      <p className="flex flex-wrap items-center gap-2">
        <span className="font-medium">{BLOCKERS[blocker.type]}</span>
        <Badge tone={blocker.confirmed ? "accent" : "warn"}>
          {blocker.confirmed ? "Checked by a person" : "Needs checking"}
        </Badge>
      </p>
      {blocker.detail && <p className="mt-1">{blocker.detail}</p>}
      {!blocker.confirmed && (
        <p className="mt-1 text-muted">AI suggested this reason. Confirm it if it is right, or edit it.</p>
      )}
      <div className="mt-3 flex gap-2">
        {!blocker.confirmed && (
          <Button
            variant="primary"
            disabled={mutation.isPending}
            onClick={() => mutation.mutate({ blockerConfirmed: true })}
          >
            <Check size={16} aria-hidden="true" />
            Confirm
          </Button>
        )}
        <Button onClick={onEdit} disabled={mutation.isPending}>
          <Pencil size={14} aria-hidden="true" />
          Edit
        </Button>
      </div>
    </>
  );
}

export function BlockerCard({ application }) {
  const [isEditing, setIsEditing] = useState(false);
  const mutation = useUpdateApplication(application);
  const { blocker, outcome } = application;

  // Nobody was turned down here, so there is no reason to show.
  if (!blocker && ["hired", "active"].includes(outcome)) return null;

  function stopEditing() {
    mutation.reset();
    setIsEditing(false);
  }

  function renderContent() {
    if (isEditing) return <BlockerForm blocker={blocker} mutation={mutation} onDone={stopEditing} />;
    if (!blocker) return <Button onClick={() => setIsEditing(true)}>Add why they were not hired</Button>;
    return <BlockerSummary blocker={blocker} mutation={mutation} onEdit={() => setIsEditing(true)} />;
  }

  return (
    <div className="mt-3 rounded-lg border border-line bg-page p-3">
      {renderContent()}
      {mutation.isError && (
        <p role="alert" className="mt-2 text-danger">
          Not saved. {mutation.error.message}
        </p>
      )}
    </div>
  );
}

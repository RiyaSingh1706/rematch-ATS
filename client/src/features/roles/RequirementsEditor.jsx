import { Plus, Trash2 } from "lucide-react";
import { Button } from "../../components/Button.jsx";
import { IconButton } from "../../components/IconButton.jsx";
import { Panel } from "../../components/Panel.jsx";
import { Select } from "../../components/Select.jsx";
import { newRequirement } from "./roleForm.js";

const GROUPS = [
  { kind: "must", title: "Must have", empty: "Nothing here yet. A role needs at least one must-have to match well." },
  { kind: "nice", title: "Nice to have", empty: "Nothing here yet." },
];
const KINDS = { must: "Must have", nice: "Nice to have" };
const WEIGHTS = { 3: "Very important", 2: "Important", 1: "Less important" };
const INPUT = "h-9 w-full min-w-0 rounded-lg border border-control bg-surface px-3 placeholder:text-muted";

function Requirement({ item, onChange, onRemove }) {
  const name = item.label || "new requirement";
  return (
    <li className="grid gap-2 border-t border-line py-3 first:border-t-0 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto_auto_auto] sm:items-center">
      <input
        aria-label="Requirement"
        placeholder="What the person needs"
        required
        maxLength={200}
        value={item.label}
        onChange={(event) => onChange({ label: event.target.value })}
        className={INPUT}
      />
      <input
        aria-label={`Skill for ${name}`}
        placeholder="Skill, if it is one"
        maxLength={80}
        value={item.skill}
        onChange={(event) => onChange({ skill: event.target.value })}
        className={INPUT}
      />
      <Select label={`Kind of ${name}`} options={KINDS} value={item.kind} onChange={(kind) => onChange({ kind })} />
      <Select
        label={`Weight of ${name}`}
        options={WEIGHTS}
        value={item.weight}
        onChange={(weight) => onChange({ weight: Number(weight) })}
      />
      <IconButton
        label={`Remove ${name}`}
        icon={Trash2}
        onClick={onRemove}
        className="text-muted hover:bg-hover hover:text-danger"
      />
    </li>
  );
}

export function RequirementsEditor({ requirements, onChange }) {
  const update = (key, changes) =>
    onChange(requirements.map((item) => (item.key === key ? { ...item, ...changes } : item)));

  return (
    <Panel title="Requirements">
      <p className="text-muted">
        The skill is what we compare with a candidate&apos;s skills. Leave it empty for things such as leading a team.
      </p>
      {GROUPS.map(({ kind, title, empty }) => {
        const items = requirements.filter((item) => item.kind === kind);
        return (
          <section key={kind} aria-label={title} className="mt-5">
            <h3 className="font-semibold">
              {title} <span className="font-normal text-muted">({items.length})</span>
            </h3>
            {items.length === 0 && <p className="py-3 text-muted">{empty}</p>}
            <ul>
              {items.map((item) => (
                <Requirement
                  key={item.key}
                  item={item}
                  onChange={(changes) => update(item.key, changes)}
                  onRemove={() => onChange(requirements.filter((other) => other !== item))}
                />
              ))}
            </ul>
            <Button onClick={() => onChange([...requirements, newRequirement({ kind })])}>
              <Plus size={16} aria-hidden="true" />
              Add
            </Button>
          </section>
        );
      })}
    </Panel>
  );
}

import { Plus, X } from "lucide-react";
import { useState } from "react";
import { Button } from "../../components/Button.jsx";
import { Panel } from "../../components/Panel.jsx";
import { withKey } from "./draft.js";

/** Click a skill to see its proof in the resume. The cross removes it. */
export function SkillsEditor({ skills, onChange, activeKey, onSelect, hasResume }) {
  const [name, setName] = useState("");

  function add() {
    const clean = name.trim();
    const exists = skills.some((skill) => skill.name.toLowerCase() === clean.toLowerCase());
    if (clean && !exists) onChange([...skills, withKey({ name: clean, quote: "" })]);
    setName("");
  }

  return (
    <Panel title="Skills">
      {hasResume && skills.length > 0 && (
        <p className="mb-3 text-muted">Click a skill to see where the resume mentions it.</p>
      )}
      <ul className="flex flex-wrap gap-1.5">
        {skills.map((skill) => {
          const isActive = skill.key === activeKey;
          return (
            <li key={skill.key} className={`flex items-center rounded-md ${isActive ? "bg-match" : "bg-hover"}`}>
              <button type="button" aria-pressed={isActive} onClick={() => onSelect(skill)} className="py-1 pl-2">
                {skill.name}
              </button>
              <button
                type="button"
                aria-label={`Remove ${skill.name}`}
                onClick={() => onChange(skills.filter((other) => other !== skill))}
                className="px-1.5 py-1.5 text-muted hover:text-danger"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-3 flex gap-2">
        <input
          type="text"
          aria-label="Add a skill"
          placeholder="Add a skill"
          maxLength={80}
          value={name}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault(); // Enter adds the skill and does not save the whole form
            add();
          }}
          className="h-9 min-w-0 flex-1 rounded-lg border border-control bg-surface px-3 placeholder:text-muted"
        />
        <Button onClick={add} disabled={!name.trim()}>
          <Plus size={16} aria-hidden="true" />
          Add
        </Button>
      </div>
    </Panel>
  );
}

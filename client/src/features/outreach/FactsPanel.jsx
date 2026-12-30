import { Check } from "lucide-react";
import { Panel } from "../../components/Panel.jsx";

/** Everything AI was told about this person. The marked ones are in the email. */
export function FactsPanel({ facts, used, isChecked }) {
  return (
    <Panel title="Facts used">
      <p className="mb-3 text-muted">
        This is all that AI knows. It never sees old reasons, ratings or notes.
        {isChecked && " A mark means that the email uses it."}
      </p>
      <ul className="grid gap-2">
        {facts.map(({ id, text }) => {
          const isUsed = isChecked && used.includes(id);
          return (
            <li key={id} className="grid grid-cols-[1rem_1fr] gap-x-2.5">
              {isUsed ? <Check size={16} role="img" aria-label="Used" className="mt-0.5 text-accent" /> : <span />}
              <span className={`min-w-0 break-words ${isChecked && !isUsed ? "text-muted" : ""}`}>{text}</span>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

import { useState } from "react";
import { Button } from "../../components/Button.jsx";
import { Panel } from "../../components/Panel.jsx";
import { DEFAULT_PERCENTS, isSame, moveSlider, PART_NAMES } from "./weights.js";

const LABELS = {
  must: "Must-have skills",
  nice: "Nice-to-have skills",
  exp: "Years of experience",
  sem: "Similar kind of work",
  past: "How it went last time",
};

function Slider({ part, value, onMove, isDisabled }) {
  return (
    <label className="grid gap-1">
      <span className="flex justify-between gap-3">
        <span>{LABELS[part]}</span>
        <span className="font-medium tabular-nums">{value}%</span>
      </span>
      <input
        type="range"
        min={0}
        max={100}
        value={value}
        disabled={isDisabled}
        aria-valuetext={`${value} percent`}
        onChange={(event) => onMove(part, Number(event.target.value))}
        className="w-full accent-accent disabled:opacity-45"
      />
    </label>
  );
}

/**
 * Five sliders that always add up to 100%. Moving one only changes the order on this screen.
 * Nothing is saved until the recruiter says so.
 */
export function WeightPanel({ percents, saved, onChange, save, isLocked }) {
  // While one slider moves, the others are worked out from where they were before it started to move.
  // Otherwise they would lose their proportions on the way to 100 and back.
  const [start, setStart] = useState(null);
  const isChanged = !isSame(percents, saved);

  function move(part, value) {
    const isSameMove = start?.part === part && isSame(start.result, percents);
    const from = isSameMove ? start.from : percents;
    const result = moveSlider(from, part, value);
    setStart({ part, from, result });
    onChange(result);
  }

  return (
    <Panel title="What counts most">
      <div className="grid gap-3">
        {PART_NAMES.map((part) => (
          <Slider key={part} part={part} value={percents[part]} onMove={move} isDisabled={isLocked || save.isPending} />
        ))}
      </div>
      <p className="mt-3 text-muted">
        {isLocked
          ? "You can change this when the match has finished."
          : "It always adds up to 100%. Old interview results can be unfair. Set the last one to 0% to rank without them."}
      </p>
      {isChanged && (
        <div className="mt-3 border-t border-line pt-3">
          <p role="status">This is a preview. Nothing is saved yet.</p>
          <div className="mt-2 flex gap-2">
            <Button variant="primary" disabled={isLocked || save.isPending} onClick={() => save.mutate()}>
              {save.isPending ? "Saving" : "Save this order"}
            </Button>
            <Button disabled={save.isPending} onClick={() => onChange(saved)}>
              Cancel
            </Button>
          </div>
        </div>
      )}
      {!isSame(percents, DEFAULT_PERCENTS) && !isLocked && (
        <button
          type="button"
          disabled={save.isPending}
          onClick={() => onChange(DEFAULT_PERCENTS)}
          className="mt-3 text-accent underline underline-offset-4"
        >
          Back to the normal weights
        </button>
      )}
      {save.isError && (
        <p role="alert" className="mt-2 text-danger">
          Not saved. {save.error.message}
        </p>
      )}
    </Panel>
  );
}

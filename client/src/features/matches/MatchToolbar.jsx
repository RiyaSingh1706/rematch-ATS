import { Search } from "lucide-react";
import { Select } from "../../components/Select.jsx";
import { BLOCKER_CHECKS, CONFIDENCE } from "../../lib/labels.js";

const TABS = [["", "Everyone"], ["new", "Not decided"], ["shortlisted", "Shortlisted"], ["dismissed", "Dismissed"]];
const KEYS = [["↑ ↓", "move"], ["Enter", "details"], ["S", "shortlist"], ["D", "dismiss"], ["U", "undo"], ["X", "select"]];

/** Who to show, the filters, and "select all". */
export function MatchToolbar({ matches, shown, view, selected, onSelectAll }) {
  const { filters, setFilter, clear, isActive } = view;
  const count = (decision) => (decision ? matches.filter((match) => match.decision === decision).length : matches.length);
  const isAllSelected = shown.length > 0 && shown.every(({ _id }) => selected.has(_id));

  return (
    <div className="grid gap-3">
      <div role="group" aria-label="Which people to show" className="flex flex-wrap gap-1">
        {TABS.map(([decision, label]) => (
          <button
            key={label}
            type="button"
            aria-pressed={filters.show === decision}
            onClick={() => setFilter("show", decision)}
            className={`h-9 rounded-lg px-3 font-medium ${
              filters.show === decision ? "bg-accent-soft text-accent" : "text-muted hover:bg-hover"
            }`}
          >
            {label} <span className="font-normal tabular-nums">{count(decision)}</span>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-48 flex-1">
          <span className="sr-only">Search in this ranking</span>
          <Search size={16} aria-hidden="true" className="absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
          <input
            type="search"
            placeholder="Name, title or city"
            value={filters.q}
            onChange={(event) => setFilter("q", event.target.value)}
            className="h-9 w-full rounded-full border border-control bg-surface pr-3 pl-9 placeholder:text-muted"
          />
        </label>
        <Select
          label="Contact now?"
          options={{ "": "Contact now: any", ...BLOCKER_CHECKS }}
          value={filters.reason}
          onChange={(value) => setFilter("reason", value)}
        />
        <Select
          label="How sure we are"
          options={{ "": "How sure: any", ...CONFIDENCE }}
          value={filters.sure}
          onChange={(value) => setFilter("sure", value)}
        />
        {isActive && (
          <button type="button" onClick={clear} className="px-1 text-accent underline underline-offset-4">
            Clear
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-muted">
        <label className="flex items-center gap-2 pl-4">
          <input
            type="checkbox"
            checked={isAllSelected}
            disabled={!shown.length}
            onChange={() => onSelectAll(!isAllSelected)}
            className="size-4 accent-accent"
          />
          Select all {shown.length} shown
        </label>
        <p className="text-xs max-md:hidden">
          Click a person, then:{" "}
          {KEYS.map(([key, action]) => (
            <span key={key} className="ml-2 whitespace-nowrap">
              <kbd className="rounded border border-line bg-surface px-1 font-sans">{key}</kbd> {action}
            </span>
          ))}
        </p>
      </div>
    </div>
  );
}

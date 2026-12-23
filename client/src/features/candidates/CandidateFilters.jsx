import { Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "../../components/Button.jsx";
import { Select } from "../../components/Select.jsx";
import { BLOCKERS, OUTCOMES, STAGES, TEAMS } from "../../lib/labels.js";

function SearchBox({ value, onChange }) {
  const [text, setText] = useState(value);
  const timer = useRef(null);
  const latestOnChange = useRef(onChange);

  useEffect(() => {
    latestOnChange.current = onChange;
  });

  // Follow the URL when it changes from outside, such as Back or Clear.
  useEffect(() => setText(value), [value]);
  useEffect(() => () => clearTimeout(timer.current), []);

  function handleChange(event) {
    const next = event.target.value;
    setText(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => latestOnChange.current(next.trim()), 300);
  }

  return (
    <div className="relative w-full lg:w-72">
      <Search
        size={16}
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
      />
      <input
        type="search"
        aria-label="Search candidates"
        placeholder="Name, skill, title or city"
        maxLength={100}
        value={text}
        onChange={handleChange}
        className="h-9 w-full rounded-md border border-control bg-surface pr-3 pl-9 placeholder:text-muted"
      />
    </div>
  );
}

export function CandidateFilters({ filters, setFilter, clearFilters, hasFilters }) {
  const select = (key, label, allLabel, options) => (
    <Select
      label={label}
      allLabel={allLabel}
      options={options}
      value={filters[key]}
      onChange={(value) => setFilter(key, value)}
    />
  );

  return (
    <div className="grid grid-cols-2 gap-2 lg:flex lg:flex-wrap">
      <div className="col-span-2">
        <SearchBox value={filters.q} onChange={(value) => setFilter("q", value)} />
      </div>
      {select("tag", "Team", "All teams", TEAMS)}
      {select("blocker", "Why they were not hired", "Any reason", BLOCKERS)}
      {select("stage", "Stage reached", "Any stage", STAGES)}
      {select("outcome", "Outcome", "Any outcome", OUTCOMES)}
      {hasFilters && (
        <Button onClick={clearFilters} className="border-transparent bg-transparent text-muted">
          <X size={16} aria-hidden="true" />
          Clear filters
        </Button>
      )}
    </div>
  );
}

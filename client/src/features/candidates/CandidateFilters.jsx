import { Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "../../components/Button.jsx";
import { useDebounced } from "../../lib/useDebounced.js";
import { FilterMenu } from "./FilterMenu.jsx";

function SearchBox({ value, onChange }) {
  const [text, setText] = useState(value);
  const apply = useDebounced(onChange);

  // Follow the URL when it changes from outside, such as Back or Clear all.
  useEffect(() => setText(value), [value]);

  return (
    <div className="relative min-w-0 flex-1 sm:max-w-72">
      <Search
        size={16}
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted"
      />
      <input
        type="search"
        aria-label="Search candidates"
        placeholder="Name, skill, title or city"
        maxLength={100}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          apply.run(event.target.value.trim());
        }}
        onBlur={apply.flush}
        className="h-9 w-full rounded-full border border-control bg-surface pr-4 pl-10 placeholder:text-muted"
      />
    </div>
  );
}

export function CandidateFilters({ q, filters, setSearch, setFilters, clearAll, hasFilters }) {
  return (
    <div className="relative flex flex-wrap items-center gap-2">
      <FilterMenu filters={filters} onChange={setFilters} />
      <SearchBox value={q} onChange={setSearch} />
      {hasFilters && (
        <Button onClick={clearAll} className="border-transparent bg-transparent text-muted">
          <X size={16} aria-hidden="true" />
          Clear all
        </Button>
      )}
    </div>
  );
}

import { ListFilter, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigationType } from "react-router";
import { Button } from "../../components/Button.jsx";
import { useDebounced } from "../../lib/useDebounced.js";
import { newFilter } from "./filterFields.js";
import { FilterRow } from "./FilterRow.jsx";

const MAX_FILTERS = 10;

function FilterPanel({ filters, apply }) {
  // The panel keeps its own rows, because a row you are still filling in is not in the URL yet.
  const [rows, setRows] = useState(() => (filters.length ? filters : [newFilter()]));

  function update(next, { typing = false } = {}) {
    setRows(next);
    apply.run(next);
    if (!typing) apply.flush();
  }

  return (
    <>
      {rows.length > 0 && (
        <div className="mb-3 grid gap-3 border-b border-line pb-3 sm:gap-2">
          {rows.map((row, index) => (
            <FilterRow
              key={index}
              filter={row}
              onChange={(changed, options) =>
                update(rows.map((other, i) => (i === index ? changed : other)), options)
              }
              onRemove={() => update(rows.filter((_, i) => i !== index))}
            />
          ))}
        </div>
      )}
      <Button disabled={rows.length >= MAX_FILTERS} onClick={() => setRows([...rows, newFilter()])}>
        <Plus size={16} aria-hidden="true" />
        Add a filter
      </Button>
    </>
  );
}

export function FilterMenu({ filters, onChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const container = useRef(null);
  const button = useRef(null);
  const apply = useDebounced(onChange);
  const location = useLocation();
  const navigationType = useNavigationType();

  // Back and Forward can bring different filters, so start again with fresh rows.
  useEffect(() => {
    if (navigationType === "POP") setIsOpen(false);
  }, [location.key, navigationType]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const close = () => {
      apply.flush();
      setIsOpen(false);
    };
    function handlePointerDown(event) {
      if (!container.current.contains(event.target)) close();
    }
    function handleKeyDown(event) {
      if (event.key !== "Escape") return;
      close();
      button.current.focus();
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  });

  const isHighlighted = isOpen || filters.length > 0;

  return (
    <div ref={container}>
      <button
        ref={button}
        type="button"
        aria-expanded={isOpen}
        aria-controls="filter-panel"
        onClick={() => setIsOpen(!isOpen)}
        className={`flex h-9 items-center gap-2 rounded-lg px-3 font-medium ${
          isHighlighted ? "bg-accent-soft text-accent" : "hover:bg-hover"
        }`}
      >
        <ListFilter size={16} aria-hidden="true" />
        Filter
        {filters.length > 0 && (
          <span className="rounded-full bg-accent px-1.5 text-xs leading-5 text-surface tabular-nums">
            {filters.length}
          </span>
        )}
      </button>
      {isOpen && (
        <div
          id="filter-panel"
          role="group"
          aria-label="Filters"
          className="absolute top-full left-0 z-20 mt-2 w-full max-w-2xl rounded-xl border border-control bg-surface p-3 shadow-lg shadow-black/10"
        >
          <FilterPanel filters={filters} apply={apply} />
        </div>
      )}
    </div>
  );
}

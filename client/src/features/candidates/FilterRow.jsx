import { Trash2, X } from "lucide-react";
import { Select } from "../../components/Select.jsx";
import { FILTER_FIELDS, newFilter } from "./filterFields.js";

const FIELD_LABELS = Object.fromEntries(
  Object.entries(FILTER_FIELDS).map(([key, field]) => [key, field.label]),
);

function ValueInput({ field, value, onChange }) {
  const { label, options, range } = FILTER_FIELDS[field];

  if (options) {
    return (
      <Select
        label={`${label} value`}
        placeholder="Choose one"
        options={options}
        value={value}
        onChange={(next) => onChange(next)}
        className="w-full"
      />
    );
  }
  return (
    <span className="relative flex min-w-0">
      <input
        type={range ? "number" : "text"}
        {...range}
        maxLength={100}
        aria-label={`${label} value`}
        placeholder={range ? `${range.min} to ${range.max}` : "Type a value"}
        value={value}
        onChange={(event) => onChange(event.target.value, { typing: true })}
        className="h-9 w-full rounded-lg border border-control bg-surface pr-9 pl-3 placeholder:text-muted"
      />
      {value && (
        <button
          type="button"
          aria-label={`Clear ${label} value`}
          onClick={() => onChange("")}
          className="absolute top-1/2 right-2 flex size-5 -translate-y-1/2 items-center justify-center rounded-full bg-accent-soft text-accent"
        >
          <X size={12} aria-hidden="true" />
        </button>
      )}
    </span>
  );
}

export function FilterRow({ filter, onChange, onRemove }) {
  const { label, operators } = FILTER_FIELDS[filter.field];

  return (
    <div className="grid grid-cols-[1fr_1fr_auto] gap-2 sm:grid-cols-[11rem_10rem_minmax(0,1fr)_auto]">
      <Select
        label="Filter by"
        options={FIELD_LABELS}
        value={filter.field}
        onChange={(field) => onChange(newFilter(field))}
      />
      <Select
        label="Condition"
        options={operators}
        value={filter.operator}
        onChange={(operator) => onChange({ ...filter, operator })}
        className="max-sm:col-span-2"
      />
      <div className="max-sm:col-span-2">
        <ValueInput
          key={filter.field}
          field={filter.field}
          value={filter.value}
          onChange={(value, options) => onChange({ ...filter, value }, options)}
        />
      </div>
      <button
        type="button"
        aria-label={`Remove ${label} filter`}
        onClick={onRemove}
        className="flex size-9 items-center justify-center rounded-lg border border-control text-muted hover:bg-hover hover:text-danger"
      >
        <Trash2 size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

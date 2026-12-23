import { ChevronDown } from "lucide-react";

// options is an object such as { runner_up: "Runner-up" }.
export function Select({ label, allLabel, options, value, onChange }) {
  return (
    <span className="relative inline-flex">
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`h-9 w-full appearance-none rounded-md border bg-surface pr-8 pl-3 ${
          value ? "border-accent font-medium text-accent" : "border-control"
        }`}
      >
        <option value="">{allLabel}</option>
        {Object.entries(options).map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
      <ChevronDown
        size={14}
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-muted"
      />
    </span>
  );
}

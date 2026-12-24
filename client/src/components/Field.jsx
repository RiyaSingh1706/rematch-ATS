const CONTROL = "w-full rounded-lg border border-control bg-surface px-3 placeholder:text-muted";

function Label({ text, children }) {
  return (
    <label className="grid gap-1">
      <span className="font-medium">{text}</span>
      {children}
    </label>
  );
}

export function TextField({ label, onChange, ...props }) {
  return (
    <Label text={label}>
      <input type="text" onChange={(e) => onChange(e.target.value)} className={`h-9 ${CONTROL}`} {...props} />
    </Label>
  );
}

export function TextArea({ label, onChange, ...props }) {
  return (
    <Label text={label}>
      <textarea rows={3} onChange={(e) => onChange(e.target.value)} className={`py-2 ${CONTROL}`} {...props} />
    </Label>
  );
}

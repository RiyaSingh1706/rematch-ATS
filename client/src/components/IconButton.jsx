// A button with only an icon. The label is read by screen readers and shown on hover.
export function IconButton({ label, icon: Icon, className = "", ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`flex size-8 items-center justify-center rounded-lg ${className}`}
      {...props}
    >
      <Icon size={16} aria-hidden="true" />
    </button>
  );
}

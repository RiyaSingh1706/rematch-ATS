export function Button({ className = "", type = "button", ...props }) {
  return (
    <button
      type={type}
      className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-line bg-surface px-3 font-medium hover:bg-hover disabled:cursor-not-allowed disabled:opacity-45 ${className}`}
      {...props}
    />
  );
}

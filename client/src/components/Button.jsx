const VARIANTS = {
  plain: "border-line bg-surface hover:bg-hover",
  primary: "border-transparent bg-accent text-surface hover:opacity-90",
};

export function Button({ variant = "plain", className = "", type = "button", ...props }) {
  return (
    <button
      type={type}
      className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border px-3 font-medium disabled:cursor-not-allowed disabled:opacity-45 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}

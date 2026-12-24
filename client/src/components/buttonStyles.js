const VARIANTS = {
  plain: "border-line bg-surface hover:bg-hover",
  primary: "border-transparent bg-accent text-surface hover:opacity-90",
};

// Shared by Button and by links that should look like a button.
export function buttonStyles(variant = "plain") {
  return `inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border px-3 font-medium disabled:cursor-not-allowed disabled:opacity-45 ${VARIANTS[variant]}`;
}

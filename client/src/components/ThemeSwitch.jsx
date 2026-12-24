import { Moon, Sun } from "lucide-react";
import { useTheme } from "../lib/useTheme.js";

export function ThemeSwitch({ className = "" }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";
  const Icon = isDark ? Moon : Sun;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label="Dark mode"
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={toggleTheme}
      className={`h-6 w-11 rounded-full border border-control p-0.5 ${isDark ? "bg-accent-soft" : "bg-surface"} ${className}`}
    >
      <span
        className={`flex size-4.5 items-center justify-center rounded-full bg-accent text-surface transition-transform duration-200 motion-reduce:transition-none ${
          isDark ? "translate-x-5" : ""
        }`}
      >
        <Icon size={11} strokeWidth={2.5} aria-hidden="true" />
      </span>
    </button>
  );
}

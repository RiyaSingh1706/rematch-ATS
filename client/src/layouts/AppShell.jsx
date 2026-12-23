import { Moon, Sun, Users } from "lucide-react";
import { NavLink, Outlet } from "react-router";
import { useTheme } from "../lib/useTheme.js";

const NAV_ITEMS = [{ to: "/candidates", label: "Candidates", icon: Users }];

function ThemeButton() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";
  const Icon = isDark ? Sun : Moon;
  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-muted hover:bg-hover hover:text-ink"
    >
      <Icon size={16} aria-hidden="true" />
      <span className="max-md:sr-only">{isDark ? "Light mode" : "Dark mode"}</span>
    </button>
  );
}

export function AppShell() {
  return (
    <div className="min-h-screen md:grid md:grid-cols-[13rem_minmax(0,1fr)]">
      <aside className="flex items-center gap-2 border-line bg-surface px-3 py-2 max-md:border-b md:sticky md:top-0 md:h-screen md:flex-col md:items-stretch md:border-r md:py-4">
        <div className="flex items-center gap-2 px-2 text-base font-semibold tracking-tight md:mb-4">
          <img src="/favicon.svg" alt="" className="size-6" />
          Rematch
        </div>
        <nav aria-label="Main" className="flex gap-1 md:flex-1 md:flex-col">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-md px-2.5 py-2 font-medium ${
                  isActive ? "bg-accent-soft text-accent" : "text-muted hover:bg-hover hover:text-ink"
                }`
              }
            >
              <Icon size={16} aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="max-md:ml-auto md:grid">
          <ThemeButton />
        </div>
      </aside>
      <main className="px-4 py-6 md:px-8">
        <Outlet />
      </main>
    </div>
  );
}

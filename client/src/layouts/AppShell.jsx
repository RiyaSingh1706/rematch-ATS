import { PanelLeftClose, PanelLeftOpen, Users } from "lucide-react";
import { NavLink, Outlet } from "react-router";
import { FullscreenButton } from "../components/FullscreenButton.jsx";
import { IconButton } from "../components/IconButton.jsx";
import { ThemeSwitch } from "../components/ThemeSwitch.jsx";
import { useSidebar } from "../lib/useSidebar.js";

const NAV_ITEMS = [{ to: "/candidates", label: "Candidates", icon: Users }];

// On phones the sidebar becomes a bar at the top, so it only shrinks from the md size up.
export function AppShell() {
  const { isSmall, toggleSidebar } = useSidebar();
  const hideWhenSmall = isSmall ? "md:sr-only" : "";

  return (
    <div
      className={`relative min-h-screen transition-[grid-template-columns] duration-200 motion-reduce:transition-none md:grid ${
        isSmall ? "md:grid-cols-[3.75rem_minmax(0,1fr)]" : "md:grid-cols-[13rem_minmax(0,1fr)]"
      }`}
    >
      <aside className="flex items-center gap-2 overflow-hidden border-sidebar-line bg-sidebar px-3 py-2 text-sidebar-ink max-md:border-b md:sticky md:top-0 md:h-screen md:flex-col md:items-stretch md:border-r md:py-4">
        <div className="flex h-8 items-center gap-2 px-1.5 text-base font-semibold tracking-tight md:mb-4">
          <img src="/favicon.svg" alt="" className="size-6" />
          <span className={hideWhenSmall}>Rematch</span>
        </div>
        <nav aria-label="Main" className="flex gap-1 md:flex-1 md:flex-col">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              title={isSmall ? label : undefined}
              className={({ isActive }) =>
                `flex h-9 items-center gap-2.5 rounded-lg px-2.5 font-medium focus-visible:outline-sidebar-ink ${
                  isActive ? "bg-sidebar-active" : "hover:bg-sidebar-active/50"
                }`
              }
            >
              <Icon size={16} aria-hidden="true" className="shrink-0" />
              <span className={hideWhenSmall}>{label}</span>
            </NavLink>
          ))}
        </nav>
        <IconButton
          label={isSmall ? "Expand sidebar" : "Shrink sidebar"}
          icon={isSmall ? PanelLeftOpen : PanelLeftClose}
          aria-expanded={!isSmall}
          onClick={toggleSidebar}
          className="ml-0.5 hover:bg-sidebar-active focus-visible:outline-sidebar-ink max-md:hidden"
        />
      </aside>
      <div className="absolute top-3 right-4 flex items-center gap-2 md:top-3 md:right-8">
        <div className="max-md:hidden">
          <FullscreenButton />
        </div>
        <ThemeSwitch />
      </div>
      <main className="px-4 py-6 md:px-8 md:pt-10">
        <Outlet />
      </main>
    </div>
  );
}

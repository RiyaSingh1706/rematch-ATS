import { Briefcase, ChartNoAxesColumn, LayoutDashboard, LogOut, Mail, PanelLeftClose, PanelLeftOpen, Users } from "lucide-react";
import { useState } from "react";
import { NavLink, Outlet } from "react-router";
import { FullscreenButton } from "../components/FullscreenButton.jsx";
import { IconButton } from "../components/IconButton.jsx";
import { ThemeSwitch } from "../components/ThemeSwitch.jsx";
import { useLogout, useMe } from "../features/auth/queries.js";
import { useSidebar } from "../lib/useSidebar.js";
import { SidebarHandle } from "./SidebarHandle.jsx";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/candidates", label: "Candidates", icon: Users },
  { to: "/roles", label: "Roles", icon: Briefcase },
  { to: "/outreach", label: "Outreach", icon: Mail },
  { to: "/evaluation", label: "Evaluation", icon: ChartNoAxesColumn },
];

function Account({ isSmall }) {
  const { data: user } = useMe();
  const logout = useLogout();

  return (
    <div
      className={`flex items-center gap-2 max-md:mr-14 max-md:ml-auto md:border-t md:border-sidebar-ink/20 md:pt-3 ${isSmall ? "md:justify-center" : "md:pl-1.5"}`}
    >
      <div className={`min-w-0 flex-1 max-md:hidden ${isSmall ? "md:hidden" : ""}`}>
        <p className="truncate font-medium">{user?.name}</p>
        <p className="truncate text-xs opacity-80">{user?.email}</p>
      </div>
      <IconButton
        label="Sign out"
        icon={LogOut}
        disabled={logout.isPending}
        onClick={() => logout.mutate()}
        className="shrink-0 hover:bg-sidebar-active focus-visible:outline-sidebar-ink"
      />
    </div>
  );
}

// On phones the sidebar becomes a bar at the top, so it can only be resized from the md size up.
export function AppShell() {
  const sidebar = useSidebar();
  const [isDragging, setIsDragging] = useState(false);
  const { isSmall, width, toggle } = sidebar;
  const hideWhenSmall = isSmall ? "md:sr-only" : "truncate";

  return (
    <div
      style={{ "--sidebar-width": `${width}px` }}
      className={`relative min-h-screen md:grid md:grid-cols-[var(--sidebar-width)_minmax(0,1fr)] ${
        isDragging
          ? "cursor-col-resize select-none"
          : "transition-[grid-template-columns] duration-200 motion-reduce:transition-none"
      }`}
    >
      {/* The coloured column is as tall as the page. Its content stays in view while you scroll. */}
      <aside className="relative border-sidebar-line bg-sidebar text-sidebar-ink max-md:border-b md:border-r">
        <div className="flex items-center gap-2 overflow-hidden px-3 py-2 md:sticky md:top-0 md:h-screen md:flex-col md:items-stretch md:py-4">
          <div className="flex h-8 shrink-0 items-center gap-2 px-1.5 text-base font-semibold tracking-tight md:mb-4">
            <img src="/favicon.svg" alt="" className="size-6" />
            <span className={`max-sm:sr-only ${hideWhenSmall}`}>Rematch</span>
          </div>
          <nav aria-label="Main" className="flex gap-1 md:flex-1 md:flex-col">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                title={label}
                className={({ isActive }) =>
                  `flex h-9 items-center gap-2.5 rounded-lg px-2.5 font-medium focus-visible:-outline-offset-2 focus-visible:outline-sidebar-ink ${
                    isActive ? "bg-sidebar-active" : "hover:bg-sidebar-active/50"
                  }`
                }
              >
                <Icon size={16} aria-hidden="true" className="shrink-0" />
                <span className={`max-md:sr-only ${hideWhenSmall}`}>{label}</span>
              </NavLink>
            ))}
          </nav>
          <IconButton
            label={isSmall ? "Expand sidebar" : "Shrink sidebar"}
            icon={isSmall ? PanelLeftOpen : PanelLeftClose}
            aria-expanded={!isSmall}
            onClick={toggle}
            className="ml-0.5 shrink-0 hover:bg-sidebar-active focus-visible:outline-sidebar-ink max-md:hidden"
          />
          <Account isSmall={isSmall} />
        </div>
        <SidebarHandle sidebar={sidebar} isDragging={isDragging} setIsDragging={setIsDragging} />
      </aside>
      <div className="absolute top-3 right-4 flex items-center gap-2 md:right-8">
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

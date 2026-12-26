import { NavLink } from "react-router";
import { BackLink } from "../../components/BackLink.jsx";

const TABS = [
  { to: "/candidates/import/resumes", label: "Resumes" },
  { to: "/candidates/import", label: "CSV file" },
];

export function ImportHeader({ children }) {
  return (
    <>
      <title>Import candidates · Rematch</title>
      <BackLink to="/candidates">All candidates</BackLink>
      <header className="mt-4 mb-4">
        <h1 className="text-xl font-semibold tracking-tight">Import candidates</h1>
        <p className="text-muted">{children}</p>
      </header>
      <nav aria-label="Ways to import" className="mb-4 flex gap-1 border-b border-line">
        {TABS.map(({ to, label }) => (
          <NavLink
            key={to}
            to={to}
            end
            className={({ isActive }) =>
              `-mb-px border-b-2 px-3 py-2 font-medium ${
                isActive ? "border-accent text-ink" : "border-transparent text-muted hover:text-ink"
              }`
            }
          >
            {label}
          </NavLink>
        ))}
      </nav>
    </>
  );
}

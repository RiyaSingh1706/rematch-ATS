import { ArrowLeft } from "lucide-react";
import { Link } from "react-router";

export function BackLink({ to, children }) {
  return (
    <Link to={to} className="inline-flex items-center gap-1.5 text-muted hover:text-ink">
      <ArrowLeft size={16} aria-hidden="true" />
      {children}
    </Link>
  );
}

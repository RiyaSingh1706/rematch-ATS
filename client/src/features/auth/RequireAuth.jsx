import { Navigate, Outlet, useLocation } from "react-router";
import { ErrorState } from "../../components/States.jsx";
import { useMe } from "./queries.js";

// Wraps every page that needs a signed-in person.
export function RequireAuth() {
  const { data: user, error, isPending, refetch } = useMe();
  const location = useLocation();

  if (user) return <Outlet />;
  if (isPending) return <p role="status" className="p-8 text-center text-muted">Opening Rematch</p>;
  if (error) return <ErrorState title="Rematch could not open" error={error} onRetry={() => refetch()} />;

  // Remember the page they wanted, so signing in brings them straight to it.
  return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
}

import { Link } from "react-router";
import { EmptyState } from "../components/States.jsx";

export function NotFoundPage() {
  return (
    <>
      <title>Page not found · Rematch</title>
      <EmptyState
        title="Page not found"
        message="This address does not match any page in Rematch."
        action={
          <Link to="/candidates" className="font-medium text-accent underline underline-offset-4">
            Go to candidates
          </Link>
        }
      />
    </>
  );
}

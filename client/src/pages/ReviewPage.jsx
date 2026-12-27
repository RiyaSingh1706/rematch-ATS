import { useParams } from "react-router";
import { BackLink } from "../components/BackLink.jsx";
import { ErrorState, Skeleton } from "../components/States.jsx";
import { useCandidate } from "../features/candidates/queries.js";
import { ReviewForm } from "../features/review/ReviewForm.jsx";

export function ReviewPage() {
  const { id } = useParams();
  const { data, error, isPending, refetch } = useCandidate(id);

  function renderContent() {
    if (data) return <ReviewForm key={data._id} candidate={data} />;
    if (isPending) {
      return (
        <div role="status" aria-label="Loading profile" className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-96 rounded-xl" />
          <Skeleton className="h-96 rounded-xl" />
        </div>
      );
    }
    return <ErrorState title="This profile could not be loaded" error={error} onRetry={() => refetch()} />;
  }

  return (
    <>
      <title>Check profile · Rematch</title>
      <BackLink to={`/candidates/${id}`}>Back to the profile</BackLink>
      <header className="mt-4 mb-6">
        <h1 className="text-xl font-semibold tracking-tight">Check {data?.name ?? "profile"}</h1>
        <p className="text-muted">Correct anything that is wrong or missing, then save.</p>
      </header>
      {renderContent()}
    </>
  );
}

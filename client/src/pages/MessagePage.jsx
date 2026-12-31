import { Link, useParams } from "react-router";
import { BackLink } from "../components/BackLink.jsx";
import { EmptyState, ErrorState, Skeleton } from "../components/States.jsx";
import { MessageEditor } from "../features/outreach/MessageEditor.jsx";
import { useMessage } from "../features/outreach/queries.js";
import { SendingBanner } from "../features/outreach/SendingBanner.jsx";
import { StepTabs } from "../features/outreach/StepTabs.jsx";

export function MessagePage() {
  const { id } = useParams();
  const { data, error, isPending, refetch } = useMessage(id);

  function renderContent() {
    if (data) {
      return (
        <>
          <StepTabs steps={data.steps} currentId={data._id} />
          <MessageEditor key={data._id} message={data} />
        </>
      );
    }
    if (isPending) return <Skeleton className="h-96 rounded-xl" />;
    if ([400, 404].includes(error.status)) {
      return <EmptyState title="Email not found" message="It may have been removed, or the link may be wrong." />;
    }
    return <ErrorState title="This email could not be loaded" error={error} onRetry={() => refetch()} />;
  }

  const name = data?.candidate?.name ?? "Email";
  return (
    <>
      <title>{`${name} · Outreach · Rematch`}</title>
      <BackLink to="/outreach">All emails</BackLink>
      <header className="mt-4 mb-6">
        <h1 className="text-xl font-semibold tracking-tight">{name}</h1>
        {data?.role && (
          <p className="text-muted">
            About{" "}
            <Link to={`/roles/${data.role._id}/matches`} className="underline underline-offset-4 hover:text-ink">
              {data.role.title}
            </Link>
          </p>
        )}
      </header>
      <SendingBanner />
      {renderContent()}
    </>
  );
}

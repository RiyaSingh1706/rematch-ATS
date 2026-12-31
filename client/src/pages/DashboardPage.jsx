import { ErrorState, Skeleton } from "../components/States.jsx";
import { AttentionPanel } from "../features/dashboard/AttentionPanel.jsx";
import { FunnelPanel } from "../features/dashboard/FunnelPanel.jsx";
import { BlockerPanel, HealthPanel } from "../features/dashboard/PoolPanels.jsx";
import { useOverview } from "../features/dashboard/queries.js";

export function DashboardPage() {
  const { data, error, isPending, refetch } = useOverview();

  function renderContent() {
    if (isPending) {
      return (
        <div role="status" aria-label="Loading dashboard" className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <Skeleton className="h-96 rounded-xl" />
          <Skeleton className="h-96 rounded-xl" />
        </div>
      );
    }
    if (!data) return <ErrorState title="The dashboard could not be loaded" error={error} onRetry={() => refetch()} />;
    return (
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
          <FunnelPanel funnel={data.funnel} />
          <BlockerPanel blockers={data.blockers} />
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 max-lg:order-first">
          <AttentionPanel attention={data.attention} />
          <HealthPanel health={data.health} people={data.people} />
        </div>
      </div>
    );
  }

  return (
    <>
      <title>Dashboard · Rematch</title>
      <header className="mb-4 md:mt-1">
        <h1 className="text-xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-muted">Past candidates, and how far we got with them</p>
      </header>
      {renderContent()}
    </>
  );
}

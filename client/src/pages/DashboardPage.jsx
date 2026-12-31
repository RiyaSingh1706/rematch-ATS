import { Plus } from "lucide-react";
import { Link } from "react-router";
import { buttonStyles } from "../components/buttonStyles.js";
import { ErrorState, Skeleton } from "../components/States.jsx";
import { useMe } from "../features/auth/queries.js";
import { AttentionPanel } from "../features/dashboard/AttentionPanel.jsx";
import { BlockerPanel, HealthPanel } from "../features/dashboard/PoolPanels.jsx";
import { useOverview } from "../features/dashboard/queries.js";
import { RolesPanel } from "../features/dashboard/RolesPanel.jsx";
import { StepsPanel } from "../features/dashboard/StepsPanel.jsx";

const COLUMNS = "grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[minmax(0,1fr)_21rem]";

export function DashboardPage() {
  const { data: user } = useMe();
  const { data, error, isPending, refetch } = useOverview();

  function renderContent() {
    if (isPending) {
      return (
        <div role="status" aria-label="Loading dashboard" className="grid gap-4">
          <Skeleton className="h-32 rounded-xl" />
          <div className={COLUMNS}>
            <Skeleton className="h-96 rounded-xl" />
            <Skeleton className="h-96 rounded-xl" />
          </div>
        </div>
      );
    }
    if (!data) return <ErrorState title="The dashboard could not be loaded" error={error} onRetry={() => refetch()} />;
    return (
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
        <StepsPanel total={data.funnel.total} />
        <div className={COLUMNS}>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
            <RolesPanel roles={data.funnel.roles} />
            <BlockerPanel blockers={data.blockers} secondLook={data.secondLook} people={data.people} />
          </div>
          <div className="grid gap-4 max-lg:order-first">
            <AttentionPanel attention={data.attention} />
            <HealthPanel health={data.health} people={data.people} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <title>Dashboard · Rematch</title>
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3 md:mt-1">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Welcome back, {user?.name.split(" ")[0]}</h1>
          <p className="text-muted">{data ? `${data.people} past candidates in your pool` : "\u00a0"}</p>
        </div>
        <Link to="/roles/new" className={buttonStyles("primary")}>
          <Plus size={16} aria-hidden="true" />
          New role
        </Link>
      </header>
      {renderContent()}
    </>
  );
}

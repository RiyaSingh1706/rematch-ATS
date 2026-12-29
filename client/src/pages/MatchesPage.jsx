import { RefreshCw, Search } from "lucide-react";
import { useParams } from "react-router";
import { BackLink } from "../components/BackLink.jsx";
import { Button } from "../components/Button.jsx";
import { EmptyState, ErrorState, Skeleton } from "../components/States.jsx";
import { MatchResults } from "../features/matches/MatchResults.jsx";
import { isUnfinished, useLatestRun, useStartRun } from "../features/matches/queries.js";
import { RunStatus } from "../features/matches/RunStatus.jsx";
import { useRole } from "../features/roles/queries.js";

function StartButton({ start, isBusy, isAgain }) {
  const Icon = isAgain ? RefreshCw : Search;
  return (
    <Button variant={isAgain ? "plain" : "primary"} disabled={isBusy || start.isPending} onClick={() => start.mutate()}>
      <Icon size={16} aria-hidden="true" />
      {isAgain ? "Run again" : "Find matches"}
    </Button>
  );
}

export function MatchesPage() {
  const { id } = useParams();
  const role = useRole(id);
  const latest = useLatestRun(id);
  const start = useStartRun(id);
  const run = latest.data;
  const isOpen = role.data?.status === "open";
  const isOutOfDate = run?.status === "done" && role.data && new Date(role.data.updatedAt) > new Date(run.startedAt);

  function renderContent() {
    const failed = [role, latest].find(({ data, error }) => error && data === undefined);
    if (failed) return <ErrorState title="The matches could not be loaded" error={failed.error} onRetry={() => failed.refetch()} />;
    if (role.isPending || latest.isPending) return <Skeleton className="h-96 rounded-xl" />;
    if (!run) {
      return (
        <div className="rounded-xl border border-line bg-surface">
          <EmptyState
            title="No matches yet"
            message={isOpen ? "Look through everyone who applied before." : "Publish this role first. Then we look for people."}
            action={isOpen && <StartButton start={start} />}
          />
        </div>
      );
    }
    return (
      <div className="grid gap-4">
        <RunStatus run={run} />
        {isOutOfDate && (
          <p role="status" className="rounded-xl bg-warn-soft px-4 py-3 text-warn">
            This role has changed since this ranking. Run it again to use the new version.
          </p>
        )}
        <MatchResults run={run} />
      </div>
    );
  }

  return (
    <>
      <title>{`Matches for ${role.data?.title ?? "role"} · Rematch`}</title>
      <BackLink to={`/roles/${id}`}>Back to the role</BackLink>
      <header className="mt-4 mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Matches</h1>
          <p className="text-muted">{role.data?.title}</p>
        </div>
        {run && isOpen && <StartButton start={start} isBusy={isUnfinished(run)} isAgain />}
      </header>
      {start.isError && (
        <p role="alert" className="mb-4 text-danger">
          {start.error.message}
        </p>
      )}
      {renderContent()}
    </>
  );
}

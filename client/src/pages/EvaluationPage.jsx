import { RefreshCw } from "lucide-react";
import { Button } from "../components/Button.jsx";
import { ErrorState, Skeleton } from "../components/States.jsx";
import { Comparison } from "../features/evaluation/Comparison.jsx";
import { GroupCheck, HistoryEffect } from "../features/evaluation/Fairness.jsx";
import { GradingStatus } from "../features/evaluation/GradingStatus.jsx";
import { Method } from "../features/evaluation/Method.jsx";
import { Mistakes } from "../features/evaluation/Mistakes.jsx";
import { isBusy, useGradingProgress, useLatestEvaluation, useStartEvaluation } from "../features/evaluation/queries.js";
import { RoleResults } from "../features/evaluation/RoleResults.jsx";
import { formatDateTime } from "../lib/format.js";

function RunNotice({ run }) {
  if (run?.status === "failed") {
    return (
      <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-danger">
        The last comparison did not finish. {run.error?.message} Finished answers are saved, so trying again continues from there.
      </p>
    );
  }
  if (!isBusy(run)) return null;
  const { done, total } = run.progress;
  return (
    <p role="status" className="rounded-xl bg-accent-soft px-4 py-3 text-accent">
      {run.isWaiting ? `${run.error?.message ?? "AI is busy."} We try again soon.` : `Comparing: ${done} of ${total} roles done.`} The first
      time takes a few minutes, because AI reads every resume. You can leave this page.
    </p>
  );
}

function Results({ finished: { report, finishedAt, isRepeat, notReadByAi } }) {
  return (
    <>
      <p className="text-muted">
        Measured {formatDateTime(finishedAt)}.
        {isRepeat === true && " Exactly the same rankings as the time before."}
        {isRepeat === false && " The rankings are different from the time before, so something in the engine has changed."}
      </p>
      <Comparison report={report} />
      <Mistakes report={report} />
      <RoleResults report={report} />
      <HistoryEffect report={report} />
      <GroupCheck report={report} />
      <Method notReadByAi={notReadByAi} />
    </>
  );
}

export function EvaluationPage() {
  const progress = useGradingProgress();
  const latest = useLatestEvaluation();
  const start = useStartEvaluation();
  const { run, finished } = latest.data ?? {};

  function renderContent() {
    const failed = [progress, latest].find(({ data, error }) => error && data === undefined);
    if (failed) return <ErrorState title="The evaluation could not be loaded" error={failed.error} onRetry={() => failed.refetch()} />;
    if (progress.isPending || latest.isPending) return <Skeleton className="h-96 rounded-xl" />;
    return (
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
        <RunNotice run={run} />
        {finished ? <Results finished={finished} /> : !isBusy(run) && <GradingStatus progress={progress.data} start={start} />}
      </div>
    );
  }

  return (
    <>
      <title>Evaluation · Rematch</title>
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3 md:mt-1">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Evaluation</h1>
          <p className="text-muted">Does our ranking find better people than a simple search? Tested with made-up people.</p>
        </div>
        {finished && (
          <Button disabled={isBusy(run) || start.isPending} onClick={() => start.mutate()}>
            <RefreshCw size={16} aria-hidden="true" />
            Run again
          </Button>
        )}
      </header>
      {finished && start.isError && <p role="alert" className="mb-4 text-danger">{start.error.message}</p>}
      {renderContent()}
    </>
  );
}

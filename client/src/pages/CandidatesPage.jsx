import { Button } from "../components/Button.jsx";
import { Pagination } from "../components/Pagination.jsx";
import { EmptyState, ErrorState } from "../components/States.jsx";
import { CandidateFilters } from "../features/candidates/CandidateFilters.jsx";
import { CandidatesTable } from "../features/candidates/CandidatesTable.jsx";
import { useCandidates } from "../features/candidates/queries.js";
import { useCandidateFilters } from "../features/candidates/useCandidateFilters.js";

export function CandidatesPage() {
  const { filters, page, setFilter, setPage, clearFilters, hasFilters } = useCandidateFilters();
  const { data, error, isPending, isError, isPlaceholderData, refetch } = useCandidates(filters, page);

  function changePage(next) {
    setPage(next);
    window.scrollTo({ top: 0 });
  }

  function renderResults() {
    if (isError) {
      return <ErrorState title="Candidates could not be loaded" error={error} onRetry={refetch} />;
    }
    if (data?.items.length === 0) {
      if (data.total > 0) {
        return (
          <EmptyState
            title="This page is empty"
            message={`There are ${data.total} candidates, but not this many pages.`}
            action={<Button onClick={() => changePage(1)}>Go to the first page</Button>}
          />
        );
      }
      return hasFilters ? (
        <EmptyState
          title="No candidates match these filters"
          message="Try removing a filter or using fewer words in the search."
          action={<Button onClick={clearFilters}>Clear filters</Button>}
        />
      ) : (
        <EmptyState
          title="No candidates yet"
          message="Run npm run seed in the server folder to add the 300 sample candidates."
        />
      );
    }
    return (
      <>
        <CandidatesTable candidates={data?.items} isLoading={isPending} isUpdating={isPlaceholderData} />
        {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onChange={changePage} />}
      </>
    );
  }

  return (
    <>
      <title>Candidates · Rematch</title>
      <header className="mb-4">
        <h1 className="text-xl font-semibold tracking-tight">Candidates</h1>
        <p aria-live="polite" className="text-muted tabular-nums">
          {data ? `${data.total}${hasFilters ? " matching" : ""} ${data.total === 1 ? "candidate" : "candidates"}` : " "}
        </p>
      </header>
      <CandidateFilters
        filters={filters}
        setFilter={setFilter}
        clearFilters={clearFilters}
        hasFilters={hasFilters}
      />
      <section aria-label="Results" className="mt-4 overflow-hidden rounded-lg border border-line bg-surface">
        {renderResults()}
      </section>
    </>
  );
}

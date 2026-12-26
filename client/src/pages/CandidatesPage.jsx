import { Upload } from "lucide-react";
import { Link } from "react-router";
import { Button } from "../components/Button.jsx";
import { buttonStyles } from "../components/buttonStyles.js";
import { Pagination } from "../components/Pagination.jsx";
import { EmptyState, ErrorState } from "../components/States.jsx";
import { CandidateFilters } from "../features/candidates/CandidateFilters.jsx";
import { CandidatesTable } from "../features/candidates/CandidatesTable.jsx";
import { useCandidates } from "../features/candidates/queries.js";
import { useCandidateFilters } from "../features/candidates/useCandidateFilters.js";

// The words to mark in the table, so people can see why each row matched.
function highlightWords(q, filters) {
  const typed = (field) =>
    filters.filter((f) => f.field === field && f.operator === "contains").map((f) => f.value);
  const searched = q.split(/\s+/).filter(Boolean);
  return {
    name: searched,
    title: [...searched, ...typed("title")],
    city: [...searched, ...typed("city")],
    skill: [...searched, ...typed("skill")],
  };
}

export function CandidatesPage() {
  const { q, filters, query, hasFilters, setSearch, setFilters, setPage, clearAll } = useCandidateFilters();
  const { data, error, isPending, isError, isPlaceholderData, refetch } = useCandidates(query);

  function changePage(next) {
    setPage(next);
    window.scrollTo({ top: 0 });
  }

  function renderResults() {
    if (isError) {
      return <ErrorState title="Candidates could not be loaded" error={error} onRetry={() => refetch()} />;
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
          action={<Button onClick={clearAll}>Clear all</Button>}
        />
      ) : (
        <EmptyState
          title="No candidates yet"
          message="Import a CSV file to add your first people."
          action={
            <Link to="/candidates/import/resumes" className={buttonStyles("primary")}>
              Import candidates
            </Link>
          }
        />
      );
    }
    return (
      <>
        <CandidatesTable
          candidates={data?.items}
          highlight={highlightWords(q, filters)}
          isLoading={isPending}
          isUpdating={isPlaceholderData}
        />
        {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onChange={changePage} />}
      </>
    );
  }

  return (
    <>
      <title>Candidates · Rematch</title>
      <header className="mb-4 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Candidates</h1>
          <p aria-live="polite" className="text-muted tabular-nums">
            {data ? `${data.total}${hasFilters ? " matching" : ""} ${data.total === 1 ? "candidate" : "candidates"}` : " "}
          </p>
        </div>
        <Link to="/candidates/import/resumes" className={buttonStyles()}>
          <Upload size={16} aria-hidden="true" />
          Import
        </Link>
      </header>
      <CandidateFilters
        q={q}
        filters={filters}
        setSearch={setSearch}
        setFilters={setFilters}
        clearAll={clearAll}
        hasFilters={hasFilters}
      />
      <section aria-label="Results" className="mt-4 overflow-hidden rounded-xl border border-line bg-surface">
        {renderResults()}
      </section>
    </>
  );
}

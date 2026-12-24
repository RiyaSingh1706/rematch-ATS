import { useSearchParams } from "react-router";
import { fromParam, isComplete, toParam } from "./filterFields.js";

function buildParams({ q, filters, page = 1 }) {
  return new URLSearchParams([
    ...(q ? [["q", q]] : []),
    ...filters.filter(isComplete).map(toParam),
    ...(page > 1 ? [["page", String(page)]] : []),
  ]);
}

function readParams(params) {
  return {
    q: params.get("q") ?? "",
    filters: [...params].map(fromParam).filter(Boolean),
    page: Math.max(1, Number.parseInt(params.get("page"), 10) || 1),
  };
}

// The search and filters live in the URL, so they survive a refresh and can be shared as a link.
export function useCandidateFilters() {
  const [params, setParams] = useSearchParams();
  const current = readParams(params);

  // Changing the search or a filter goes back to the first page, unless nothing really changed.
  // "replace" stops every pause in typing from filling up the Back button.
  function change(changes) {
    setParams(
      (now) => {
        const before = readParams(now);
        const after = { ...before, ...changes };
        const isSame =
          buildParams({ ...before, page: 1 }).toString() === buildParams({ ...after, page: 1 }).toString();
        return isSame ? now : buildParams({ ...after, page: 1 });
      },
      { replace: true },
    );
  }

  return {
    ...current,
    query: buildParams(current).toString(),
    hasFilters: current.q !== "" || current.filters.length > 0,
    setSearch: (q) => change({ q }),
    setFilters: (filters) => change({ filters }),
    setPage: (page) => setParams((now) => buildParams({ ...readParams(now), page })),
    clearAll: () => setParams({}),
  };
}

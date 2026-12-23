import { useSearchParams } from "react-router";

const FILTER_KEYS = ["q", "tag", "blocker", "stage", "outcome"];

// The filters live in the URL, so they survive a refresh and can be shared as a link.
export function useCandidateFilters() {
  const [params, setParams] = useSearchParams();

  const filters = Object.fromEntries(FILTER_KEYS.map((key) => [key, params.get(key) ?? ""]));
  const page = Math.max(1, Number.parseInt(params.get("page"), 10) || 1);

  function setFilter(key, value) {
    setParams(
      (current) => {
        if (value) current.set(key, value);
        else current.delete(key);
        current.delete("page"); // a new filter always starts at the first page
        return current;
      },
      { replace: key === "q" }, // typing should not fill up the Back button
    );
  }

  function setPage(next) {
    setParams((current) => {
      if (next > 1) current.set("page", next);
      else current.delete("page");
      return current;
    });
  }

  return {
    filters,
    page,
    setFilter,
    setPage,
    clearFilters: () => setParams({}),
    hasFilters: FILTER_KEYS.some((key) => filters[key]),
  };
}

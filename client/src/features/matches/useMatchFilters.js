import { useSearchParams } from "react-router";

const NAMES = ["show", "reason", "sure", "q"];

const FILTERS = {
  show: (match, value) => match.decision === value,
  reason: (match, value) => match.blockerCheck.status === value,
  sure: (match, value) => match.confidence === value,
  q: ({ candidate }, value) =>
    [candidate.name, candidate.currentTitle, candidate.location].some((text) =>
      text?.toLowerCase().includes(value.trim().toLowerCase()),
    ),
};

/** The filters of the ranking. They live in the address, so they survive a refresh and can be shared. */
export function useMatchFilters() {
  const [params, setParams] = useSearchParams();
  const filters = Object.fromEntries(NAMES.map((name) => [name, params.get(name) ?? ""]));

  function setFilter(name, value) {
    setParams(
      (current) => {
        if (value) current.set(name, value);
        else current.delete(name);
        return current;
      },
      { replace: true },
    );
  }

  return {
    filters,
    setFilter,
    clear: () => setParams({}, { replace: true }),
    isActive: NAMES.some((name) => filters[name]),
    apply: (matches) =>
      matches.filter((match) => NAMES.every((name) => !filters[name] || FILTERS[name](match, filters[name]))),
  };
}

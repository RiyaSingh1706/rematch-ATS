import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api.js";

export function useCandidates(query) {
  return useQuery({
    queryKey: ["candidates", "list", query],
    queryFn: ({ signal }) => api(`/candidates?${query}`, { signal }),
    placeholderData: keepPreviousData, // keep the old rows visible while new ones load
  });
}

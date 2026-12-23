import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api.js";

export function useCandidates(filters, page) {
  const active = Object.entries(filters).filter(([, value]) => value);
  const query = new URLSearchParams([...active, ["page", page]]).toString();

  return useQuery({
    queryKey: ["candidates", "list", query],
    queryFn: ({ signal }) => api(`/candidates?${query}`, { signal }),
    placeholderData: keepPreviousData, // keep the old rows visible while new ones load
  });
}

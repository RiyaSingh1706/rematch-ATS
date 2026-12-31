import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api.js";

export function useOverview() {
  return useQuery({
    queryKey: ["analytics", "overview"],
    queryFn: ({ signal }) => api("/analytics/overview", { signal }),
    staleTime: 0, // almost everything in the app changes these numbers
  });
}

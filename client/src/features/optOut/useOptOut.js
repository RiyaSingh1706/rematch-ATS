import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api.js";

const path = (token) => `/public/opt-out/${encodeURIComponent(token)}`;

/** Only looks. Opening the page changes nothing, because mail scanners open links too. */
export const useOptOutInfo = (token) =>
  useQuery({ queryKey: ["opt-out", token], queryFn: ({ signal }) => api(path(token), { signal }) });

export function useOptOut(token) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api(path(token), { method: "POST" }),
    onSuccess: (info) => queryClient.setQueryData(["opt-out", token], info),
  });
}

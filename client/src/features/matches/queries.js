import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api.js";

const CHECK_EVERY = 2000;
const latestRunKey = (roleId) => ["roles", "latest-run", roleId];

export const isUnfinished = (run) => ["queued", "running"].includes(run?.status);

/** The newest run of a role, or null. Asks again every 2 seconds, but only while it is still busy. */
export function useLatestRun(roleId) {
  return useQuery({
    queryKey: latestRunKey(roleId),
    queryFn: async ({ signal }) => (await api(`/roles/${roleId}/match-runs/latest`, { signal })).run,
    staleTime: 0, // publishing a role starts a new run, so always ask when the page opens
    refetchInterval: ({ state }) => (isUnfinished(state.data) ? CHECK_EVERY : false),
  });
}

/** The people in a run. The first ranking is there early, and it changes when AI has read the best ones. */
export function useMatches(run) {
  return useQuery({
    queryKey: ["matches", run?._id, run?.step, run?.status],
    queryFn: ({ signal }) => api(`/match-runs/${run._id}/matches`, { signal }),
    enabled: Boolean(run?.stats?.pool),
    placeholderData: keepPreviousData,
  });
}

export function useStartRun(roleId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api(`/roles/${roleId}/match-runs`, { method: "POST" }),
    onSuccess: (run) => queryClient.setQueryData(latestRunKey(roleId), run),
  });
}

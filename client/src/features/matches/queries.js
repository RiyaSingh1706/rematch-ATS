import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api.js";

const CHECK_EVERY = 2000;
const latestRunKey = (roleId) => ["roles", "latest-run", roleId];
const feedbackKey = (roleId) => ["roles", "feedback", roleId];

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

/** Shortlists or dismisses one or more people, or takes it back with the decision "new". */
export function useDecide(run) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ ids, ...choice }) =>
      ids.length === 1
        ? api(`/matches/${ids[0]}`, { method: "PATCH", body: choice })
        : api("/matches", { method: "PATCH", body: { ids, ...choice } }),
    onSuccess: (_, { ids, decision, dismissReason }) => {
      const change = (match) => (ids.includes(match._id) ? { ...match, decision, dismissReason } : match);
      queryClient.setQueriesData(
        { queryKey: ["matches", run._id] },
        (data) => data && { ...data, items: data.items.map(change) },
      );
      return queryClient.invalidateQueries({ queryKey: feedbackKey(run.roleId) });
    },
  });
}

/** Saves the weights. The answer has the new weights, and the browser already knows the new order. */
export function useSaveWeights(roleId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (weights) => api(`/roles/${roleId}/weights`, { method: "PATCH", body: { weights } }),
    onSuccess: ({ run }) => {
      if (run) queryClient.setQueryData(latestRunKey(roleId), run);
      return queryClient.invalidateQueries({ queryKey: feedbackKey(roleId) });
    },
  });
}

/** Why people were dismissed for this role, and one change that could help. */
export function useFeedback(run) {
  return useQuery({
    queryKey: [...feedbackKey(run.roleId), run._id],
    queryFn: ({ signal }) => api(`/roles/${run.roleId}/feedback`, { signal }),
    staleTime: 0, // the role can change on another page
  });
}

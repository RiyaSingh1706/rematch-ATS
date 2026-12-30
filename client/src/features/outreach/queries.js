import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api.js";

export const MOST_AT_ONCE = 10; // the server has the same limit
const CHECK_EVERY = 2000;
const LIST = ["outreach", "list"];
const messageKey = (id) => ["outreach", "message", id];

const isBusy = ({ state }) => ["writing", "checking"].includes(state);

/** One row for each person and role. Asks again every 2 seconds, but only while AI is still busy. */
export function useOutreachList({ queue, roleId, page }) {
  const query = new URLSearchParams({ page, ...(queue && { queue }), ...(roleId && { roleId }) });
  return useQuery({
    queryKey: [...LIST, String(query)],
    queryFn: ({ signal }) => api(`/outreach?${query}`, { signal }),
    placeholderData: keepPreviousData,
    staleTime: 0,
    refetchInterval: ({ state }) => (state.data?.items.some(({ messages }) => messages.some(isBusy)) ? CHECK_EVERY : false),
  });
}

export function useMessage(id) {
  return useQuery({
    queryKey: messageKey(id),
    queryFn: ({ signal }) => api(`/outreach/${id}`, { signal }),
    staleTime: 0,
    refetchInterval: ({ state }) => (state.data?.steps.some(isBusy) ? CHECK_EVERY : false),
  });
}

export function useStartOutreach() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ matchIds, tone }) =>
      matchIds.length === 1
        ? api(`/matches/${matchIds[0]}/outreach`, { method: "POST", body: { tone } })
        : api("/outreach", { method: "POST", body: { matchIds, tone } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: LIST }),
  });
}

/** Every change answers with the new message, so the screen shows it at once. */
function useMessageAction(id, send) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: send,
    onSuccess: async (message) => {
      await queryClient.cancelQueries({ queryKey: messageKey(id) }); // an older answer may still be on its way
      queryClient.setQueryData(messageKey(id), message);
      queryClient.invalidateQueries({ queryKey: ["outreach"], predicate: ({ queryKey }) => queryKey[2] !== id });
    },
    // The text on the screen may be old, so get the newest one.
    onError: () => queryClient.invalidateQueries({ queryKey: messageKey(id) }),
  });
}

const post = (id, action) => (body) => api(`/outreach/${id}/${action}`, { method: "POST", body });

export const useSaveMessage = (id) =>
  useMessageAction(id, (body) => api(`/outreach/${id}`, { method: "PATCH", body }));
export const useRewrite = (id) => useMessageAction(id, post(id, "rewrite"));
export const useRecheck = (id) => useMessageAction(id, post(id, "check"));
export const useApprove = (id) => useMessageAction(id, post(id, "approve"));

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api.js";

const LIST = ["candidates", "list"];
const detailKey = (id) => ["candidates", "detail", id];
const roleMatchesKey = (id) => ["candidates", "role-matches", id];
const CHECK_EVERY = 2000;

export function useCandidates(query) {
  return useQuery({
    queryKey: [...LIST, query],
    queryFn: ({ signal }) => api(`/candidates?${query}`, { signal }),
    placeholderData: keepPreviousData, // keep the old rows visible while new ones load
  });
}

export function useCandidate(id) {
  return useQuery({
    queryKey: detailKey(id),
    queryFn: ({ signal }) => api(`/candidates/${id}`, { signal }),
  });
}

export function useUpdateCandidate(id) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (changes) => api(`/candidates/${id}`, { method: "PATCH", body: changes }),
    onSuccess: (candidate) => {
      queryClient.setQueryData(detailKey(id), candidate);
      queryClient.invalidateQueries({ queryKey: ["outreach"] }); // "Do not contact" also cancels emails
      queryClient.invalidateQueries({ queryKey: roleMatchesKey(id) }); // and hides the roles that fit
      return queryClient.invalidateQueries({ queryKey: LIST });
    },
  });
}

export function useUpdateApplication({ _id, candidateId }) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (changes) => api(`/applications/${_id}`, { method: "PATCH", body: changes }),
    onSuccess: (updated) => {
      queryClient.setQueryData(detailKey(candidateId), (candidate) =>
        candidate && {
          ...candidate,
          applications: candidate.applications.map((item) => (item._id === _id ? updated : item)),
        },
      );
      queryClient.invalidateQueries({ queryKey: roleMatchesKey(candidateId) }); // closing one starts a check
      return queryClient.invalidateQueries({ queryKey: LIST });
    },
  });
}

export const isChecking = (data) => ["queued", "running"].includes(data?.check?.status);

/** The open roles this person fits. Asks again every 2 seconds, but only while a check is busy. */
export function useRoleMatches(id) {
  return useQuery({
    queryKey: roleMatchesKey(id),
    queryFn: ({ signal }) => api(`/candidates/${id}/role-matches`, { signal }),
    staleTime: 0, // roles open and close on other pages
    refetchInterval: ({ state }) => (isChecking(state.data) ? CHECK_EVERY : false),
  });
}

export function useCheckRoles(id) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api(`/candidates/${id}/role-matches`, { method: "POST" }),
    onSuccess: (data) => queryClient.setQueryData(roleMatchesKey(id), data),
  });
}

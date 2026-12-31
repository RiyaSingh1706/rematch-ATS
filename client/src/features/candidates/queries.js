import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api.js";

const LIST = ["candidates", "list"];
const detailKey = (id) => ["candidates", "detail", id];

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
      return queryClient.invalidateQueries({ queryKey: LIST });
    },
  });
}

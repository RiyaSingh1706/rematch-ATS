import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api.js";

const CHECK_EVERY = 2000;
const PROGRESS = ["evaluation", "progress"];
const LATEST = ["evaluation", "latest"];
const peopleKey = (roleKey) => ["evaluation", "people", roleKey];

export const isBusy = (run) => ["queued", "running"].includes(run?.status);

export function useGradingProgress() {
  return useQuery({ queryKey: PROGRESS, queryFn: ({ signal }) => api("/evaluation/grades", { signal }), staleTime: 0 });
}

export function usePeopleToGrade(roleKey) {
  return useQuery({
    queryKey: peopleKey(roleKey),
    queryFn: ({ signal }) => api(`/evaluation/grades/${roleKey}`, { signal }),
  });
}

/** Shows the new grade at once, and takes it back when it could not be saved. */
export function useSaveGrade(roleKey) {
  const queryClient = useQueryClient();
  const show = (candidateId, grade) =>
    queryClient.setQueryData(peopleKey(roleKey), (data) =>
      data && { ...data, items: data.items.map((item) => (item.candidateId === candidateId ? { ...item, grade } : item)) },
    );
  return useMutation({
    mutationFn: ({ candidateId, grade }) => api(`/evaluation/grades/${roleKey}/${candidateId}`, { method: "PUT", body: { grade } }),
    onMutate: ({ candidateId, grade }) => show(candidateId, grade),
    onError: (_, { candidateId, before }) => show(candidateId, before),
    onSettled: () => queryClient.invalidateQueries({ queryKey: PROGRESS }),
  });
}

/** { run, finished, earlier }. Asks again every 2 seconds, but only while a run is busy. */
export function useLatestEvaluation() {
  return useQuery({
    queryKey: LATEST,
    queryFn: ({ signal }) => api("/evaluation/latest", { signal }),
    staleTime: 0,
    refetchInterval: ({ state }) => (isBusy(state.data?.run) ? CHECK_EVERY : false),
  });
}

export function useStartEvaluation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api("/evaluation/run", { method: "POST" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["evaluation"] }),
  });
}

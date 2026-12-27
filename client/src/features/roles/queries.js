import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api.js";

const LIST = ["roles", "list"];
const detailKey = (id) => ["roles", "detail", id];

export function useRoles(page) {
  return useQuery({
    queryKey: [...LIST, page],
    queryFn: ({ signal }) => api(`/roles?page=${page}`, { signal }),
  });
}

export function useRole(id) {
  return useQuery({
    queryKey: detailKey(id),
    queryFn: ({ signal }) => api(`/roles/${id}`, { signal }),
  });
}

export function useParseRole() {
  return useMutation({ mutationFn: (text) => api("/roles/parse", { method: "POST", body: { text } }) });
}

/** Creates the role the first time and updates it after that. With publish, it is also opened. */
export function useSaveRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, changes, publish }) => {
      const saved = id
        ? await api(`/roles/${id}`, { method: "PATCH", body: changes })
        : await api("/roles", { method: "POST", body: changes });
      if (!publish) return saved;
      try {
        return await api(`/roles/${saved._id}/publish`, { method: "POST" });
      } catch (error) {
        error.savedRole = saved; // saved, but not published: a second try must not create it again
        throw error;
      }
    },
    onSettled: (role, error) => {
      const latest = role ?? error?.savedRole;
      if (latest) queryClient.setQueryData(detailKey(latest._id), latest);
      return queryClient.invalidateQueries({ queryKey: LIST });
    },
  });
}

export function useCloseRole(id) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api(`/roles/${id}/close`, { method: "POST" }),
    onSuccess: (role) => {
      queryClient.setQueryData(detailKey(id), role);
      return queryClient.invalidateQueries({ queryKey: LIST });
    },
  });
}

export function useDeleteRole(id) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api(`/roles/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: detailKey(id) });
      return queryClient.invalidateQueries({ queryKey: LIST });
    },
  });
}

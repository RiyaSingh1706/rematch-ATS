import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { api } from "../../lib/api.js";

const UPLOADS = ["uploads"];
const CHECK_EVERY = 2000;

export const isUnfinished = (upload) => ["queued", "running"].includes(upload.status);

/** The recent uploads. Asks again every 2 seconds, but only while something is still being read. */
export function useUploads() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: UPLOADS,
    queryFn: ({ signal }) => api("/jobs/queue", { signal }),
    refetchInterval: ({ state }) => (state.data?.items.some(isUnfinished) ? CHECK_EVERY : false),
  });

  // When a resume is finished, the candidates list is out of date.
  const doneCount = query.data?.items.filter((upload) => upload.status === "done").length;
  const lastDoneCount = useRef(doneCount);
  useEffect(() => {
    if (lastDoneCount.current !== undefined && doneCount > lastDoneCount.current) {
      queryClient.invalidateQueries({ queryKey: ["candidates"] });
    }
    lastDoneCount.current = doneCount;
  }, [doneCount, queryClient]);

  return query;
}

const MAX_FILES = 20;
const MAX_BYTES = 5 * 1024 * 1024;

function checkFiles(files) {
  if (files.length > MAX_FILES) throw new Error(`You can upload up to ${MAX_FILES} files at a time.`);
  const tooBig = files.find((file) => file.size > MAX_BYTES);
  if (tooBig) throw new Error(`${tooBig.name} is bigger than 5 MB.`);
}

export function useUploadResumes() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (files) => {
      checkFiles(files);
      const body = new FormData();
      for (const file of files) body.append("files", file);
      return api("/candidates/upload", { method: "POST", body });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: UPLOADS }),
  });
}

export function useRetryUpload(id) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (details) => api(`/jobs/queue/${id}/retry`, { method: "POST", body: details }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: UPLOADS }),
  });
}

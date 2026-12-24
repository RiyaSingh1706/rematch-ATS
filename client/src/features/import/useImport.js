import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api } from "../../lib/api.js";

const MAX_BYTES = 900_000; // the server accepts requests up to 1 MB

async function readFile(file) {
  if (!file.name.toLowerCase().endsWith(".csv")) {
    throw new Error("This is not a CSV file. In Excel, use Save As and choose CSV UTF-8.");
  }
  if (file.size > MAX_BYTES) {
    throw new Error("This file is too big. Split it into smaller files of up to 2,000 people.");
  }
  return file.text();
}

const send = (csv, commit) => api("/candidates/import", { method: "POST", body: { csv, commit } });

// Step 1 checks the file and saves nothing. Step 2 sends the same file again and saves it.
export function useImport() {
  const queryClient = useQueryClient();
  const [file, setFile] = useState(null);

  const check = useMutation({
    mutationFn: async (chosen) => {
      const csv = await readFile(chosen);
      const result = await send(csv, false);
      setFile({ name: chosen.name, csv });
      return result;
    },
  });
  const save = useMutation({
    mutationFn: () => send(file.csv, true),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["candidates"] }),
  });

  function reset() {
    check.reset();
    save.reset();
    setFile(null);
  }

  return { check, save, reset, fileName: file?.name, result: save.data ?? check.data };
}

import { ColumnGuide } from "../features/import/ColumnGuide.jsx";
import { FilePicker } from "../features/import/FilePicker.jsx";
import { ImportHeader } from "../features/import/ImportHeader.jsx";
import { ImportResult } from "../features/import/ImportResult.jsx";
import { useImport } from "../features/import/useImport.js";

export function ImportPage() {
  const { check, save, reset, fileName, result } = useImport();

  return (
    <>
      <ImportHeader>Add many people at once from a CSV file, with one person in each row.</ImportHeader>
      {result ? (
        <ImportResult result={result} fileName={fileName} save={save} onReset={reset} />
      ) : (
        <div className="grid gap-4">
          <FilePicker onPick={check.mutate} isChecking={check.isPending} error={check.error} />
          <ColumnGuide />
        </div>
      )}
    </>
  );
}

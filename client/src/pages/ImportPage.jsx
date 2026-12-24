import { BackLink } from "../components/BackLink.jsx";
import { ColumnGuide } from "../features/import/ColumnGuide.jsx";
import { FilePicker } from "../features/import/FilePicker.jsx";
import { ImportResult } from "../features/import/ImportResult.jsx";
import { useImport } from "../features/import/useImport.js";

export function ImportPage() {
  const { check, save, reset, fileName, result } = useImport();

  return (
    <>
      <title>Import candidates · Rematch</title>
      <BackLink to="/candidates">All candidates</BackLink>
      <header className="mt-4 mb-6">
        <h1 className="text-xl font-semibold tracking-tight">Import candidates</h1>
        <p className="text-muted">Add many people at once from a CSV file, with one person in each row.</p>
      </header>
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

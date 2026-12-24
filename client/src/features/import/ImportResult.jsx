import { useState } from "react";
import { Link } from "react-router";
import { Badge } from "../../components/Badge.jsx";
import { Button } from "../../components/Button.jsx";
import { buttonStyles } from "../../components/buttonStyles.js";

const STATUS = {
  error: { label: "Needs fixing", tone: "danger" },
  duplicate: { label: "Duplicate", tone: "warn" },
  ready: { label: "Ready", tone: "accent" },
};
const ORDER = Object.keys(STATUS); // problems first
const ROWS_SHOWN = 100;

const people = (count) => `${count} ${count === 1 ? "person" : "people"}`;

function Row({ row, isSaved }) {
  const { label, tone } = isSaved && row.status === "ready" ? { label: "Imported", tone: "accent" } : STATUS[row.status];
  return (
    <tr className="border-t border-line align-top">
      <td className="px-4 py-2.5 text-muted tabular-nums">{row.row}</td>
      <td className="px-4 py-2.5">
        <p className="font-medium">{row.name || "No name"}</p>
        <p className="break-all text-muted">{row.email || "No email"}</p>
      </td>
      <td className="px-4 py-2.5 max-md:hidden">{row.jobTitle || <span className="text-muted">None</span>}</td>
      <td className="px-4 py-2.5">
        <Badge tone={tone}>{label}</Badge>
        {row.problems.map((problem) => (
          <p key={problem} className="mt-1">
            {problem}
          </p>
        ))}
        {row.candidateId && (
          <Link to={`/candidates/${row.candidateId}`} className="text-accent underline underline-offset-4">
            Open their page
          </Link>
        )}
      </td>
    </tr>
  );
}

function RowsTable({ rows, isSaved }) {
  const [showAll, setShowAll] = useState(false);
  const sorted = rows.toSorted((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || a.row - b.row);
  const visible = showAll ? sorted : sorted.slice(0, ROWS_SHOWN);

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      <table className="w-full text-left">
        <thead>
          <tr className="text-xs text-muted">
            <th scope="col" className="px-4 py-2.5 font-medium">Row</th>
            <th scope="col" className="px-4 py-2.5 font-medium">Person</th>
            <th scope="col" className="px-4 py-2.5 font-medium max-md:hidden">Applied for</th>
            <th scope="col" className="px-4 py-2.5 font-medium">Result</th>
          </tr>
        </thead>
        <tbody>
          {visible.map((row) => (
            <Row key={row.row} row={row} isSaved={isSaved} />
          ))}
        </tbody>
      </table>
      {visible.length < sorted.length && (
        <div className="border-t border-line p-3 text-center">
          <Button onClick={() => setShowAll(true)}>Show all {sorted.length} rows</Button>
        </div>
      )}
    </div>
  );
}

export function ImportResult({ result, fileName, save, onReset }) {
  const { counts, ignoredColumns, rows } = result;
  const isSaved = save.isSuccess;
  const skipped = [
    counts.duplicate > 0 && `${people(counts.duplicate)} already in the list`,
    counts.error > 0 && `${people(counts.error)} with something to fix`,
  ].filter(Boolean);

  return (
    <>
      <div className="mb-4 rounded-xl border border-line bg-surface p-4 md:p-5">
        <div role="status">
          <h2 className="text-base font-semibold">
            {isSaved ? `${people(result.imported)} imported` : `${people(counts.ready)} ready to import`}
          </h2>
          <p className="text-muted">
            {skipped.length ? `Not included: ${skipped.join(", ")}.` : "Every row in the file is fine."}
          </p>
          {ignoredColumns.length > 0 && (
            <p className="text-muted">Columns we do not use: {ignoredColumns.join(", ")}.</p>
          )}
        </div>
        {isSaved && counts.error > 0 && (
          <p className="mt-2">Fix the rows below in your file and import it again. People already imported are skipped.</p>
        )}
        {save.isError && (
          <p role="alert" className="mt-2 text-danger">
            Nothing was imported. {save.error.message}
          </p>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          {isSaved ? (
            <Link to="/candidates" className={buttonStyles("primary")}>
              Go to candidates
            </Link>
          ) : (
            counts.ready > 0 && (
              <Button variant="primary" disabled={save.isPending} onClick={() => save.mutate()}>
                {save.isPending ? "Importing" : `Import ${people(counts.ready)}`}
              </Button>
            )
          )}
          <Button disabled={save.isPending} onClick={onReset}>
            {isSaved ? "Import another file" : "Choose a different file"}
          </Button>
        </div>
      </div>
      <h2 className="mb-2 font-semibold">{fileName}</h2>
      <RowsTable rows={rows} isSaved={isSaved} />
    </>
  );
}

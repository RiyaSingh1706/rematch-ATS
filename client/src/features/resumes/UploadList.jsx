import { Link } from "react-router";
import { Badge } from "../../components/Badge.jsx";
import { Button } from "../../components/Button.jsx";
import { MissingDetailsForm } from "./MissingDetailsForm.jsx";
import { useRetryUpload } from "./queries.js";

function describe({ status, isRetrying, error, result }) {
  if (status === "running") return { label: "Reading", tone: "accent" };
  if (status === "queued") {
    return isRetrying
      ? { label: "Trying again soon", tone: "warn", message: error?.message }
      : { label: "Waiting", tone: "neutral" };
  }
  if (status === "failed") return { label: "Not added", tone: "danger", message: error?.message };
  return result.action === "updated"
    ? { label: "Updated", tone: "accent", message: "We knew this person, so their profile was updated." }
    : { label: "Added", tone: "accent" };
}

function Item({ title, label, tone, message, action, children }) {
  return (
    <li className="border-t border-line px-4 py-3 first:border-t-0">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <p className="font-medium break-all">{title}</p>
          {message && <p className="text-muted">{message}</p>}
        </div>
        <div className="flex items-center gap-3">
          {action}
          <Badge tone={tone}>{label}</Badge>
        </div>
      </div>
      {children}
    </li>
  );
}

function CandidateLink({ id, children }) {
  return (
    <Link to={`/candidates/${id}`} className="text-accent underline underline-offset-4">
      {children}
    </Link>
  );
}

function Upload({ upload }) {
  const retry = useRetryUpload(upload.id);
  const { label, tone, message } = describe(upload);
  const needsDetails = upload.status === "failed" && upload.error?.code === "MISSING_DETAILS";
  const canRetry = upload.status === "failed" && !["MISSING_DETAILS", "NOT_A_RESUME"].includes(upload.error?.code);

  return (
    <Item
      title={upload.result?.name ?? upload.fileName}
      label={label}
      tone={tone}
      message={message ?? (upload.result ? upload.fileName : null)}
      action={
        <>
          {upload.status === "done" && <CandidateLink id={upload.result.candidateId}>Open profile</CandidateLink>}
          {canRetry && (
            <Button disabled={retry.isPending} onClick={() => retry.mutate({})}>
              Try again
            </Button>
          )}
        </>
      }
    >
      {needsDetails && <MissingDetailsForm retry={retry} />}
      {retry.isError && (
        <p role="alert" className="mt-2 text-danger">
          {retry.error.message}
        </p>
      )}
    </Item>
  );
}

// Files that never reached the queue, because something is wrong with them or we already have them.
export function SkippedFiles({ files }) {
  return (
    <section aria-label="Files not added">
      <h2 className="mb-2 font-semibold">Not added from your last upload</h2>
      <ul className="rounded-xl border border-line bg-surface">
        {files.map((file, index) => (
          <Item
            key={index}
            title={file.fileName}
            message={file.message}
            label={file.status === "duplicate" ? "Already here" : "Problem"}
            tone={file.status === "duplicate" ? "warn" : "danger"}
            action={file.candidateId && <CandidateLink id={file.candidateId}>Open profile</CandidateLink>}
          />
        ))}
      </ul>
    </section>
  );
}

export function UploadList({ uploads }) {
  return (
    <ul className="rounded-xl border border-line bg-surface">
      {uploads.map((upload) => (
        <Upload key={upload.id} upload={upload} />
      ))}
    </ul>
  );
}

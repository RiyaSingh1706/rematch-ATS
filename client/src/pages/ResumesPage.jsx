import { FileUp } from "lucide-react";
import { DropZone } from "../components/DropZone.jsx";
import { ErrorState, Skeleton } from "../components/States.jsx";
import { ImportHeader } from "../features/import/ImportHeader.jsx";
import { isUnfinished, useUploadResumes, useUploads } from "../features/resumes/queries.js";
import { SkippedFiles, UploadList } from "../features/resumes/UploadList.jsx";

export function ResumesPage() {
  const uploads = useUploads();
  const upload = useUploadResumes();
  const skipped = upload.data?.files.filter((file) => file.status !== "queued") ?? [];
  const items = uploads.data?.items ?? [];
  const waiting = items.filter(isUnfinished).length;

  function renderUploads() {
    if (uploads.isPending) return <Skeleton className="h-32 rounded-xl" />;
    if (uploads.isError && !uploads.data) {
      return <ErrorState title="Your uploads could not be loaded" error={uploads.error} onRetry={() => uploads.refetch()} />;
    }
    if (items.length === 0) return null;
    return (
      <section aria-label="Recent uploads">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4">
          <h2 className="font-semibold">Recent uploads</h2>
          <p role="status" className="text-muted">
            {waiting > 0 ? `${waiting} still to read. You can leave this page.` : "Everything is read."}
          </p>
        </div>
        <UploadList uploads={items} />
      </section>
    );
  }

  return (
    <>
      <ImportHeader>Upload resumes, and AI turns each one into a profile that you can check.</ImportHeader>
      <div className="grid gap-6">
        <DropZone
          title="Drop resumes here"
          message="PDF or Word (.docx), up to 20 files of 5 MB each."
          icon={FileUp}
          buttonLabel={upload.isPending ? "Uploading" : "Choose files"}
          inputLabel="Resume files"
          accept=".pdf,.docx"
          multiple
          isBusy={upload.isPending}
          error={upload.error}
          onFiles={upload.mutate}
        />
        {skipped.length > 0 && <SkippedFiles files={skipped} />}
        {renderUploads()}
      </div>
    </>
  );
}

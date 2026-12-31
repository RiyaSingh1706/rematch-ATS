import { useParams } from "react-router";
import { Button } from "../components/Button.jsx";
import { ErrorState, Skeleton } from "../components/States.jsx";
import { useOptOut, useOptOutInfo } from "../features/optOut/useOptOut.js";

/** The page behind the opt-out link. It works without an account and shows nobody's name. */
export function OptOutPage() {
  const { token } = useParams();
  const { data, error, isPending, refetch } = useOptOutInfo(token);
  const optOut = useOptOut(token);

  function renderContent() {
    if (isPending) return <Skeleton className="h-40 rounded-xl" />;
    if (error?.status === 404) {
      return (
        <>
          <h1 className="text-xl font-semibold tracking-tight">This link does not work</h1>
          <p className="mt-2 text-muted">Part of it may be missing. Open it again from the email, or reply to the email and ask us to stop.</p>
        </>
      );
    }
    if (!data) return <ErrorState title="This page could not be loaded" error={error} onRetry={() => refetch()} />;
    const company = data.companyName || "us";
    if (data.isOptedOut) {
      return (
        <div role="status">
          <h1 className="text-xl font-semibold tracking-tight">You are opted out</h1>
          <p className="mt-2 text-muted">You will not get any more emails from {company} about jobs. You can close this page.</p>
        </div>
      );
    }
    return (
      <>
        <h1 className="text-xl font-semibold tracking-tight">Stop emails from {company}?</h1>
        <p className="mt-2 text-muted">We will not write to you about jobs again, and any email that is still planned is cancelled.</p>
        {optOut.isError && (
          <p role="alert" className="mt-3 text-danger">
            That did not work. {optOut.error.message}
          </p>
        )}
        <Button variant="primary" className="mt-5" disabled={optOut.isPending} onClick={() => optOut.mutate()}>
          Yes, stop all emails
        </Button>
      </>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <title>Opt out</title>
      <meta name="robots" content="noindex" />
      <div className="w-full max-w-md rounded-xl border border-line bg-surface p-6 md:p-8">{renderContent()}</div>
    </main>
  );
}

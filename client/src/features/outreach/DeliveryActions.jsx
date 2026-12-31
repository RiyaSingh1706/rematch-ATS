import { Check, Clock, ExternalLink, LoaderCircle, Send, TriangleAlert, X } from "lucide-react";
import { Button } from "../../components/Button.jsx";
import { formatDateTime } from "../../lib/format.js";
import { CANCEL_REASONS } from "../../lib/labels.js";
import { isLeaving } from "./delivery.js";

function Line({ icon: Icon, tone = "text-accent", spin, children }) {
  return (
    <p className={`flex min-w-0 items-start gap-2 font-medium ${tone}`}>
      <Icon size={16} aria-hidden="true" className={`mt-0.5 shrink-0 ${spin ? "animate-spin motion-reduce:animate-none" : ""}`} />
      <span className="min-w-0 break-words">{children}</span>
    </p>
  );
}

/** What you can do with an email after it was approved, and what is happening to it. */
export function DeliveryActions({ message, isSaving, onSend, onCancel, onRestore }) {
  const { status, step, scheduledFor, sentAt, previewUrl, problem, cancelReason } = message;
  const cancel = (
    <Button disabled={isSaving} onClick={onCancel} className="ml-auto">
      {step === 1 ? "Cancel all emails" : "Cancel this email"}
    </Button>
  );

  if (status === "approved") {
    return (
      <>
        {step === 1 ? (
          <>
            <Button variant="primary" disabled={isSaving} onClick={onSend}>
              <Send size={14} aria-hidden="true" />
              Send now
            </Button>
            <Line icon={Check}>Approved. If you change it, you have to approve it again.</Line>
          </>
        ) : (
          <Line icon={Check}>Approved. It goes out by itself, some days after the first email.</Line>
        )}
        {cancel}
      </>
    );
  }
  if (status === "scheduled") {
    if (!isLeaving({ state: status, scheduledFor })) {
      return (
        <>
          <Line icon={Clock}>
            Goes out {formatDateTime(scheduledFor)}. {step === 1 ? "The daily limit is reached." : "If you change it, you have to approve it again."}
          </Line>
          {cancel}
        </>
      );
    }
    return problem?.message ? (
      <>
        <Line icon={TriangleAlert} tone="text-warn">{problem.message} We try again by ourselves.</Line>
        {cancel}
      </>
    ) : (
      <Line icon={LoaderCircle} spin>Leaving now</Line>
    );
  }
  if (status === "sent") {
    return (
      <>
        <Line icon={Check}>Sent {formatDateTime(sentAt)}</Line>
        {previewUrl && (
          <a href={previewUrl} target="_blank" rel="noreferrer" className="ml-auto inline-flex items-center gap-1.5 text-accent underline underline-offset-4">
            Open it in the test inbox
            <ExternalLink size={14} aria-hidden="true" />
          </a>
        )}
      </>
    );
  }
  if (status === "failed") {
    return (
      <>
        <Line icon={TriangleAlert} tone="text-danger">{problem?.message ?? "This email was not sent."}</Line>
        <Button variant="primary" disabled={isSaving} onClick={onSend}>
          {problem?.code === "MAYBE_SENT" ? "Send it again" : "Try again"}
        </Button>
        {cancel}
      </>
    );
  }
  return (
    <>
      <Line icon={X} tone="text-muted">{CANCEL_REASONS[cancelReason]}. This email will not go out.</Line>
      {cancelReason === "recruiter" && (
        <Button disabled={isSaving} onClick={onRestore} className="ml-auto">
          Bring it back as a draft
        </Button>
      )}
    </>
  );
}

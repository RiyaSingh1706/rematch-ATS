import { Check, RefreshCw } from "lucide-react";
import { useState } from "react";
import { Button } from "../../components/Button.jsx";
import { TextArea, TextField } from "../../components/Field.jsx";
import { Select } from "../../components/Select.jsx";
import { Skeleton } from "../../components/States.jsx";
import { TONES } from "../../lib/labels.js";
import { ChecksPanel } from "./ChecksPanel.jsx";
import { EmailPreview } from "./EmailPreview.jsx";
import { FactsPanel } from "./FactsPanel.jsx";
import { useApprove, useRecheck, useRewrite, useSaveMessage } from "./queries.js";
import { RewriteModal } from "./RewriteModal.jsx";

const countWords = (text) => text.trim().split(/\s+/).filter(Boolean).length;

function whyNotApprove({ state }, hasChanges) {
  if (hasChanges) return "Save your changes first.";
  if (state === "ready") return null;
  if (state === "writing" || state === "checking") return "Wait until the checks are done.";
  return "Both checks have to pass first.";
}

/** The email on the left, and what the checks say about it on the right. */
export function MessageEditor({ message }) {
  const { _id, state, status, version, wordLimit, footer } = message;
  const [draft, setDraft] = useState(null); // { subject, body, version }: changes that are not saved yet
  const [tone, setTone] = useState(message.tone);
  const [isPreview, setIsPreview] = useState(false);
  const [isAsking, setIsAsking] = useState(false);
  const save = useSaveMessage(_id);
  const rewrite = useRewrite(_id);
  const recheck = useRecheck(_id);
  const approve = useApprove(_id);

  const { subject, body } = draft ?? message;
  const words = countWords(body);
  const isWriting = state === "writing";
  const isLocked = !["draft", "approved"].includes(status);
  const isSaving = [save, rewrite, recheck, approve].some(({ isPending }) => isPending);
  const failed = [save, rewrite, recheck, approve].find(({ isError }) => isError);
  const waitFor = whyNotApprove(message, Boolean(draft));

  // Runs one action, and forgets the error of an earlier one.
  function run(action, body, options) {
    for (const other of [save, rewrite, recheck, approve]) other.reset();
    action.mutate(body, options);
  }

  // The version belongs to the text we started from. If someone else changes it, saving is refused.
  const change = (changes) => setDraft({ version, ...draft, subject, body, ...changes });
  const startWriting = () => run(rewrite, { version, tone }, { onSuccess: () => setDraft(null) });

  function renderText() {
    if (isWriting && !message.body) {
      return (
        <div role="status" className="grid gap-3">
          <p className="text-muted">AI is writing. This often takes under a minute, and longer when Gemini is busy.</p>
          <Skeleton className="h-9 rounded-lg" />
          <Skeleton className="h-72 rounded-lg" />
        </div>
      );
    }
    if (isPreview) return <EmailPreview message={message} subject={subject} body={body} />;
    return (
      <div className="grid grid-cols-1 gap-4">
        <TextField
          label="Subject"
          maxLength={200}
          value={subject}
          disabled={isWriting || isLocked}
          onChange={(value) => change({ subject: value })}
        />
        <div>
          <TextArea
            label="Email"
            rows={14}
            maxLength={5000}
            value={body}
            disabled={isWriting || isLocked}
            onChange={(value) => change({ body: value })}
          />
          <p className={`mt-1 text-right tabular-nums ${words >= wordLimit ? "font-medium text-warn" : "text-muted"}`}>
            {words} words, has to be under {wordLimit}
          </p>
        </div>
        <div className="rounded-lg bg-hover px-3 py-2 text-xs text-muted">
          <p className="font-medium">We add this to the end of every email:</p>
          <p className="mt-1 break-words whitespace-pre-line">{footer}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <section aria-label="Email" className="rounded-xl border border-line bg-surface p-4 md:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div role="group" aria-label="View" className="flex gap-1">
            {[[false, "Edit"], [true, "Preview"]].map(([value, label]) => (
              <button
                key={label}
                type="button"
                aria-pressed={isPreview === value}
                disabled={!body}
                onClick={() => setIsPreview(value)}
                className={`h-9 rounded-lg px-3 font-medium disabled:opacity-45 ${
                  isPreview === value ? "bg-accent-soft text-accent" : "text-muted hover:bg-hover"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <Select label="Tone" options={TONES} value={tone} onChange={setTone} />
            <Button
              disabled={isWriting || isLocked || isSaving}
              onClick={() => (body ? setIsAsking(true) : startWriting())}
            >
              <RefreshCw size={14} aria-hidden="true" />
              Write again
            </Button>
          </div>
        </div>
        {renderText()}
        {failed && (
          <p role="alert" className="mt-3 text-danger">
            {failed.error.message}
          </p>
        )}
        {!isLocked && (
          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4">
            {status === "approved" && !draft ? (
              <p className="flex items-center gap-2 font-medium text-accent">
                <Check size={16} aria-hidden="true" />
                Approved. If you change it, you have to approve it again.
              </p>
            ) : (
              <>
                <Button
                  variant="primary"
                  disabled={Boolean(waitFor) || isSaving}
                  onClick={() => run(approve, { version })}
                >
                  <Check size={14} aria-hidden="true" />
                  Approve
                </Button>
                {waitFor && <p className="text-muted">{waitFor}</p>}
              </>
            )}
            {draft && (
              <div className="ml-auto flex gap-2">
                <Button disabled={isSaving} onClick={() => setDraft(null)}>
                  Undo changes
                </Button>
                <Button
                  disabled={isSaving || isWriting}
                  onClick={() => run(save, draft, { onSuccess: () => setDraft(null) })}
                >
                  Save and check
                </Button>
              </div>
            )}
          </div>
        )}
      </section>
      <aside className="grid grid-cols-1 gap-4">
        <ChecksPanel message={message} hasChanges={Boolean(draft)} recheck={recheck} />
        <FactsPanel facts={message.facts} used={message.factsUsed} isChecked={!draft && message.factsUsed.length > 0} />
      </aside>
      {isAsking && (
        <RewriteModal
          isApproved={status === "approved"}
          onClose={() => setIsAsking(false)}
          onConfirm={() => {
            setIsAsking(false);
            startWriting();
          }}
        />
      )}
    </div>
  );
}

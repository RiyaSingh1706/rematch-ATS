import { Check, RefreshCw } from "lucide-react";
import { useState } from "react";
import { Button } from "../../components/Button.jsx";
import { TextArea, TextField } from "../../components/Field.jsx";
import { Select } from "../../components/Select.jsx";
import { Skeleton } from "../../components/States.jsx";
import { TONES } from "../../lib/labels.js";
import { ChecksPanel } from "./ChecksPanel.jsx";
import { isLeaving } from "./delivery.js";
import { DeliveryActions } from "./DeliveryActions.jsx";
import { EmailPreview } from "./EmailPreview.jsx";
import { FactsPanel } from "./FactsPanel.jsx";
import { useApprove, useCancel, useRecheck, useRestore, useRewrite, useSaveMessage, useSend } from "./queries.js";
import { ReplyPanel } from "./ReplyPanel.jsx";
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
  const [changes, setDraft] = useState(null); // { subject, body, version }: changes that are not saved yet
  const [tone, setTone] = useState(message.tone);
  const [isPreview, setIsPreview] = useState(false);
  const [isAsking, setIsAsking] = useState(false);
  const save = useSaveMessage(_id);
  const rewrite = useRewrite(_id);
  const recheck = useRecheck(_id);
  const approve = useApprove(_id);
  const send = useSend(_id);
  const cancel = useCancel(_id);
  const restore = useRestore(_id);
  const actions = [save, rewrite, recheck, approve, send, cancel, restore];

  // An email that is out or cancelled can not change any more, also when somebody was still typing.
  const isLocked = ["sent", "cancelled"].includes(status) || (status === "scheduled" && isLeaving(message));
  const draft = isLocked ? null : changes;
  const { subject, body } = draft ?? message;
  const words = countWords(body);
  const isNextInLine = message.step > 1 && message.steps[0].state === "sent";
  const isWriting = state === "writing";
  const isSaving = actions.some(({ isPending }) => isPending);
  const failed = actions.find(({ isError }) => isError);
  const waitFor = whyNotApprove(message, Boolean(draft));

  // Runs one action, and forgets the error of an earlier one.
  function run(action, body, options) {
    for (const other of actions) other.reset();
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
    if (isPreview || isLocked) return <EmailPreview message={message} subject={subject} body={body} />;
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
        {!isLocked && (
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
                disabled={isWriting || isSaving}
                onClick={() => (body ? setIsAsking(true) : startWriting())}
              >
                <RefreshCw size={14} aria-hidden="true" />
                Write again
              </Button>
            </div>
          </div>
        )}
        {renderText()}
        {failed && (
          <p role="alert" className="mt-3 text-danger">
            {failed.error.message}
          </p>
        )}
        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-line pt-4">
          {status !== "draft" && !draft ? (
            <DeliveryActions
              message={message}
              isSaving={isSaving}
              onSend={() => run(send, { version })}
              onCancel={() => run(cancel)}
              onRestore={() => run(restore)}
            />
          ) : (
            <>
              <Button
                variant="primary"
                disabled={Boolean(waitFor) || isSaving}
                onClick={() => run(approve, { version })}
              >
                <Check size={14} aria-hidden="true" />
                {isNextInLine ? "Approve and schedule" : "Approve"}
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
      </section>
      <aside className="grid grid-cols-1 gap-4">
        <ReplyPanel steps={message.steps} />
        {!isLocked && <ChecksPanel message={message} hasChanges={Boolean(draft)} recheck={recheck} />}
        <FactsPanel facts={message.facts} used={message.factsUsed} isChecked={!draft && message.factsUsed.length > 0} />
      </aside>
      {isAsking && (
        <RewriteModal
          isApproved={["approved", "scheduled"].includes(status)}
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

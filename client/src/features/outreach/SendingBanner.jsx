import { FlaskConical, TriangleAlert } from "lucide-react";
import { useSending } from "./queries.js";

/** Says where emails really go. In live mode with everything set up, there is nothing to warn about. */
export function SendingBanner() {
  const { data } = useSending();
  if (!data) return null;
  const { mode, testInbox, missing, sentToday, dailyLimit } = data;
  if (mode === "live" && !missing.length) return null;

  const Icon = missing.length ? TriangleAlert : FlaskConical;
  return (
    <div role="status" className="mb-4 flex items-start gap-2.5 rounded-xl bg-warn-soft px-4 py-3 text-warn">
      <Icon size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
      <div className="min-w-0 break-words">
        <p>
          <span className="font-medium">{mode === "test" ? "Test mode." : "Live mode."}</span>{" "}
          {missing.length
            ? `Nothing can be sent yet. Add ${missing.join(", ")} to server/.env and restart the server.`
            : `Every email goes to ${testInbox}, never to a candidate.`}
        </p>
        {!missing.length && <p className="tabular-nums">{sentToday} of {dailyLimit} emails sent in the last 24 hours.</p>}
      </div>
    </div>
  );
}

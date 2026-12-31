import { useState } from "react";
import { Button } from "../../components/Button.jsx";
import { Panel } from "../../components/Panel.jsx";
import { formatDate } from "../../lib/format.js";
import { REPLIES } from "../../lib/labels.js";
import { findReply } from "./delivery.js";
import { ReplyModal } from "./ReplyModal.jsx";

/** What the person answered. It belongs to the last email that went out. */
export function ReplyPanel({ steps }) {
  const [isOpen, setIsOpen] = useState(false);
  const lastSent = steps.findLast(({ state }) => state === "sent");
  if (!lastSent) return null;
  const reply = findReply(steps);

  return (
    <Panel title="Reply">
      {reply ? (
        <>
          <p className="font-medium">{REPLIES[reply.status]}</p>
          {reply.returnAt && <p className="text-muted">Left out of every match until {formatDate(reply.returnAt)}</p>}
          {reply.note && <p className="mt-1 break-words whitespace-pre-line">{reply.note}</p>}
        </>
      ) : (
        <p className="text-muted">Did they answer? Save it here, and the follow-ups stop.</p>
      )}
      <Button className="mt-3" onClick={() => setIsOpen(true)}>
        {reply ? "Change the reply" : "Record a reply"}
      </Button>
      {isOpen && <ReplyModal id={lastSent._id} reply={reply} onClose={() => setIsOpen(false)} />}
    </Panel>
  );
}

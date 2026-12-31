import { Link } from "react-router";
import { Badge } from "../../components/Badge.jsx";
import { Panel } from "../../components/Panel.jsx";
import { Skeleton } from "../../components/States.jsx";
import { EMAIL_STEPS, REPLIES } from "../../lib/labels.js";
import { describeWhen, findReply } from "../outreach/delivery.js";
import { useOutreachList } from "../outreach/queries.js";
import { StateBadge } from "../outreach/StateBadge.jsx";

/** Every email to this person, for each role. Not shown when there are none. */
export function EmailsPanel({ candidateId }) {
  const { data, error, isPending } = useOutreachList({ candidateId, page: 1 });
  if (isPending) return <Skeleton className="h-32 rounded-xl" />;
  if (!data) {
    return (
      <Panel title="Emails">
        <p role="alert" className="text-danger">{error.message}</p>
      </Panel>
    );
  }
  if (!data.items.length) return null;

  return (
    <Panel title="Emails">
      <div className="grid gap-5">
        {data.items.map(({ role, messages }) => {
          const reply = findReply(messages);
          return (
            <section key={messages[0]._id}>
              <h3 className="flex flex-wrap items-center gap-2 font-semibold">
                {role?.title ?? "Removed role"}
                {reply && <Badge tone="accent">{REPLIES[reply.status]}</Badge>}
              </h3>
              <ol className="mt-2 grid gap-2">
                {messages.map((message) => (
                  <li key={message._id}>
                    <Link to={`/outreach/${message._id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 hover:underline">
                      <span className="w-36">{EMAIL_STEPS[message.step]}</span>
                      <StateBadge state={message.state} />
                      <span className="text-muted">{describeWhen(message)}</span>
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          );
        })}
      </div>
    </Panel>
  );
}

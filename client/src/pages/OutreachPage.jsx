import { Link, useLocation, useSearchParams } from "react-router";
import { Badge } from "../components/Badge.jsx";
import { buttonStyles } from "../components/buttonStyles.js";
import { Pagination } from "../components/Pagination.jsx";
import { EmptyState, ErrorState, Skeleton } from "../components/States.jsx";
import { findReply } from "../features/outreach/delivery.js";
import { useOutreachList } from "../features/outreach/queries.js";
import { SendingBanner } from "../features/outreach/SendingBanner.jsx";
import { StateBadge } from "../features/outreach/StateBadge.jsx";
import { EMAIL_STEPS, REPLIES } from "../lib/labels.js";

const QUEUES = [
  ["", "Everyone", "all"], ["ready", "To approve", "ready"], ["needs_fix", "Needs a fix", "needs_fix"], ["approved", "Approved", "approved"],
  ["scheduled", "Scheduled", "scheduled"], ["sent", "Sent", "sent"], ["failed", "Not sent", "failed"], ["replied", "Replied", "replied"],
];

function OutreachRow({ row: { candidate, role, messages } }) {
  const reply = findReply(messages);
  return (
    <tr className="border-t border-line align-top">
      <td className="px-4 py-3">
        <Link to={`/outreach/${messages[0]._id}`} className="font-medium hover:underline">
          {candidate?.name ?? "Removed person"}
        </Link>
        {reply && <span className="ml-2"><Badge tone="accent">{REPLIES[reply.status]}</Badge></span>}
        <p className="text-muted">{role?.title}</p>
        <ul className="mt-2 grid gap-1 md:hidden">
          {messages.map(({ _id, step, state }) => (
            <li key={_id}>
              <Link to={`/outreach/${_id}`} className="flex flex-wrap items-center justify-between gap-2">
                {EMAIL_STEPS[step]} <StateBadge state={state} />
              </Link>
            </li>
          ))}
        </ul>
      </td>
      {messages.map(({ _id, step, state }) => (
        <td key={_id} className="px-4 py-3 max-md:hidden">
          <Link
            to={`/outreach/${_id}`}
            aria-label={`${EMAIL_STEPS[step]} for ${candidate?.name}`}
            className="inline-block rounded hover:opacity-75"
          >
            <StateBadge state={state} />
          </Link>
        </td>
      ))}
    </tr>
  );
}

function SkippedPeople({ people }) {
  return (
    <div role="status" className="mb-4 rounded-xl bg-warn-soft px-4 py-3 text-warn">
      <p className="font-medium">No emails for {people.length === 1 ? "1 person" : `${people.length} people`}</p>
      <ul className="mt-1">
        {people.map(({ name, reason }) => (
          <li key={name}>
            {name}: {reason}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The approval queue: everyone who has emails, and what each email is waiting for. */
export function OutreachPage() {
  const [params, setParams] = useSearchParams();
  const { state } = useLocation();
  const queue = params.get("queue") ?? "";
  const roleId = params.get("role") ?? "";
  const page = Number(params.get("page")) || 1;
  const { data, error, isPending, refetch } = useOutreachList({ queue, roleId, page });

  function go(changes) {
    const next = { queue, role: roleId, ...changes };
    setParams(Object.entries(next).filter(([, value]) => value));
  }

  function renderContent() {
    if (isPending) return <Skeleton className="h-64 rounded-xl" />;
    if (!data) return <ErrorState title="The emails could not be loaded" error={error} onRetry={() => refetch()} />;
    if (!data.items.length) {
      return data.counts.all ? (
        <EmptyState title="Nothing here" message="No email is in this list now." />
      ) : (
        <EmptyState
          title="No emails yet"
          message="Open the matches of a role, shortlist people, and choose Emails."
          action={<Link to="/roles" className={buttonStyles("primary")}>Go to roles</Link>}
        />
      );
    }
    return (
      <>
        <table className="w-full text-left">
          <thead className="max-md:sr-only">
            <tr className="text-xs text-muted">
              {["Person and role", ...Object.values(EMAIL_STEPS)].map((title) => (
                <th key={title} scope="col" className="px-4 py-2.5 font-medium">{title}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.items.map((row) => (
              <OutreachRow key={row.messages[0]._id} row={row} />
            ))}
          </tbody>
        </table>
        {data.total > data.pageSize && (
          <Pagination page={page} pageSize={data.pageSize} total={data.total} onChange={(next) => go({ page: next })} />
        )}
      </>
    );
  }

  return (
    <>
      <title>Outreach · Rematch</title>
      <header className="mb-4 md:mt-1">
        <h1 className="text-xl font-semibold tracking-tight">Outreach</h1>
        <p className="text-muted">Nothing goes out before you approve it.</p>
      </header>
      <SendingBanner />
      {state?.skipped?.length > 0 && <SkippedPeople people={state.skipped} />}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div role="group" aria-label="Which emails to show" className="flex flex-wrap gap-1">
          {QUEUES.map(([value, label, count]) => (
            <button
              key={label}
              type="button"
              aria-pressed={queue === value}
              onClick={() => go({ queue: value })}
              className={`h-9 rounded-lg px-3 font-medium ${
                queue === value ? "bg-accent-soft text-accent" : "text-muted hover:bg-hover"
              }`}
            >
              {label} <span className="font-normal tabular-nums">{data?.counts[count] ?? ""}</span>
            </button>
          ))}
        </div>
        {roleId && (
          <button type="button" onClick={() => go({ role: "" })} className="px-1 text-accent underline underline-offset-4">
            Show all roles
          </button>
        )}
      </div>
      <div className="overflow-hidden rounded-xl border border-line bg-surface">{renderContent()}</div>
    </>
  );
}

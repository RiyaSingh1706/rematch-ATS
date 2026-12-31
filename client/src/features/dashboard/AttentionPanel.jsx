import { ChevronRight } from "lucide-react";
import { Link } from "react-router";
import { Panel } from "../../components/Panel.jsx";

const WHY = {
  never: "has no ranking yet",
  failed: "has a match that did not finish",
  changed: "has changed since its last match",
};
const people = (count) => (count === 1 ? "1 person" : `${count} people`);

function listTasks({ rolesToRun, emails, freshFits }) {
  return [
    ...freshFits.map(({ _id, name, roles }) => ({
      to: `/candidates/${_id}`,
      text: `${name} is free again and fits ${roles === 1 ? "an open role" : `${roles} open roles`}`,
    })),
    ...(emails.failed ? [{ to: "/outreach?queue=failed", text: `Emails to ${people(emails.failed)} could not be sent` }] : []),
    ...(emails.ready ? [{ to: "/outreach?queue=ready", text: `Emails to ${people(emails.ready)} wait for your approval` }] : []),
    ...(emails.needs_fix ? [{ to: "/outreach?queue=needs_fix", text: `Emails to ${people(emails.needs_fix)} need a fix` }] : []),
    ...rolesToRun.map(({ _id, title, why }) => ({ to: `/roles/${_id}/matches`, text: `${title} ${WHY[why]}` })),
  ];
}

/** Only things a person can act on now. Each line goes to the place where that happens. */
export function AttentionPanel({ attention }) {
  const tasks = listTasks(attention);
  return (
    <Panel title="Needs attention">
      {tasks.length === 0 ? (
        <p className="text-muted">Nothing is waiting for you.</p>
      ) : (
        <ul className="-mx-2 grid">
          {tasks.map(({ to, text }) => (
            <li key={to}>
              <Link to={to} className="flex items-center justify-between gap-3 rounded-lg px-2 py-2 hover:bg-hover">
                {text}
                <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

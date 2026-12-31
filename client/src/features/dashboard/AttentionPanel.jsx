import { Briefcase, ChevronRight, CircleAlert, MailCheck, PencilLine, UserCheck } from "lucide-react";
import { Link } from "react-router";
import { Panel } from "../../components/Panel.jsx";
import { STEP_COLORS } from "./stepColors.js";

const WHY = {
  never: "No ranking yet",
  failed: "The last match did not finish",
  changed: "Changed since the last match",
};
const SHOW = 6;
const people = (count) => (count === 1 ? "1 person" : `${count} people`);

function listTasks({ rolesToRun, emails, freshFits }) {
  return [
    ...(emails.failed ? [{ to: "/outreach?queue=failed", icon: CircleAlert, title: "Emails not sent", text: people(emails.failed), color: "bg-danger-soft text-danger" }] : []),
    ...(emails.ready ? [{ to: "/outreach?queue=ready", icon: MailCheck, title: "Emails to approve", text: people(emails.ready), color: STEP_COLORS.contacted.icon }] : []),
    ...(emails.needs_fix ? [{ to: "/outreach?queue=needs_fix", icon: PencilLine, title: "Emails that need a fix", text: people(emails.needs_fix), color: "bg-warn-soft text-warn" }] : []),
    ...freshFits.map(({ _id, name, roles }) => ({
      to: `/candidates/${_id}`, icon: UserCheck, title: name, text: `Free again, fits ${roles === 1 ? "1 open role" : `${roles} open roles`}`, color: STEP_COLORS.surfaced.icon,
    })),
    ...rolesToRun.map(({ _id, title, why }) => ({ to: `/roles/${_id}/matches`, icon: Briefcase, title, text: WHY[why], color: STEP_COLORS.shortlisted.icon })),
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
        <ul className="-mx-2 -mb-2 grid">
          {tasks.slice(0, SHOW).map(({ to, icon: Icon, title, text, color }) => (
            <li key={to}>
              <Link to={to} className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-hover">
                <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${color}`}>
                  <Icon size={16} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{title}</span>
                  <span className="block text-xs text-muted">{text}</span>
                </span>
                <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {tasks.length > SHOW && <p className="mt-3 text-xs text-muted">And {tasks.length - SHOW} more after these.</p>}
    </Panel>
  );
}

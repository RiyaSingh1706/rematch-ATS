import { Panel } from "../../components/Panel.jsx";

const GROUPS = [
  {
    title: "Always needed",
    columns: [
      ["name", "Full name"],
      ["email", "Used to spot people you already have"],
    ],
  },
  {
    title: "About the person, if you have it",
    columns: [
      ["phone, location, current_title", "Plain text"],
      ["total_years", "A number, such as 4.5"],
      ["skills, tags", "Separate with a semicolon: React;CSS"],
      ["consent", "granted, unknown or withdrawn"],
    ],
  },
  {
    title: "About a past application, if there was one",
    columns: [
      ["job_title, applied_at", "Needed for an application. Dates like 2025-03-28 or 28/03/2025"],
      ["stage", "applied, screen, interview, final or offer"],
      ["outcome", "rejected, withdrawn, stalled, offer_declined, hired or active"],
      ["closed_at, rating, notes", "Optional. Rating is 1 to 5"],
      ["blocker, blocker_detail", "Why they were not hired, such as runner_up or location"],
      ["blocker_skill", "Needed when blocker is skill_gap"],
    ],
  },
];

export function ColumnGuide() {
  return (
    <Panel title="Columns you can use">
      <div className="grid gap-6 lg:grid-cols-3">
        {GROUPS.map(({ title, columns }) => (
          <div key={title}>
            <h3 className="mb-2 font-medium text-muted">{title}</h3>
            <dl className="grid gap-2">
              {columns.map(([names, help]) => (
                <div key={names}>
                  <dt className="font-medium">{names}</dt>
                  <dd className="text-muted">{help}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </Panel>
  );
}

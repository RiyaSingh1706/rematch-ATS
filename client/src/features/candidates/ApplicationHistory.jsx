import { Panel } from "../../components/Panel.jsx";
import { formatDate } from "../../lib/format.js";
import { OUTCOMES, STAGES } from "../../lib/labels.js";
import { BlockerCard } from "./BlockerCard.jsx";
import { CloseApplication } from "./CloseApplication.jsx";

function Application({ application }) {
  const { jobTitle, appliedAt, closedAt, stageReached, outcome, rating, notes } = application;

  return (
    <li className="relative pb-6 pl-6 last:pb-0">
      <span aria-hidden="true" className="absolute top-1.5 left-0 size-2.5 rounded-full bg-accent" />
      <span aria-hidden="true" className="absolute top-5 bottom-0 left-1 w-px bg-line" />
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h3 className="font-semibold">{jobTitle}</h3>
        <p className="text-muted">
          {closedAt ? `${formatDate(appliedAt)} to ${formatDate(closedAt)}` : `Applied ${formatDate(appliedAt)}`}
        </p>
      </div>
      <dl className="mt-2 flex flex-wrap gap-x-8 gap-y-2">
        <div>
          <dt className="text-xs text-muted">Stage reached</dt>
          <dd>{STAGES[stageReached]}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Outcome</dt>
          <dd>{OUTCOMES[outcome]}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Interview rating</dt>
          <dd className="tabular-nums">{rating ? `${rating.toFixed(1)} out of 5` : "Not rated"}</dd>
        </div>
      </dl>
      {notes && (
        <div className="mt-3">
          <p className="text-xs text-muted">Interviewer notes</p>
          <p className="max-w-prose whitespace-pre-line">{notes}</p>
        </div>
      )}
      {outcome === "active" && <CloseApplication application={application} />}
      <BlockerCard application={application} />
    </li>
  );
}

export function ApplicationHistory({ applications }) {
  return (
    <Panel title="Application history">
      {applications.length === 0 ? (
        <p className="text-muted">This person has no applications yet.</p>
      ) : (
        <ol>
          {applications.map((application) => (
            <Application key={application._id} application={application} />
          ))}
        </ol>
      )}
    </Panel>
  );
}

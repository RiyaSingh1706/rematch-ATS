import { Badge } from "../../components/Badge.jsx";
import { Skeleton } from "../../components/States.jsx";
import { formatMonth } from "../../lib/format.js";
import { BLOCKERS, OUTCOMES, STAGES } from "../../lib/labels.js";
import { contactStatus } from "./contactStatus.js";

// Smaller screens hide the less important columns.
const COLUMNS = [
  { label: "Candidate", className: "sm:min-w-56" },
  { label: "Skills", className: "max-2xl:hidden" },
  { label: "Applied for", className: "max-xl:hidden" },
  { label: "Got to", className: "max-lg:hidden whitespace-nowrap" },
  { label: "Rating", className: "max-sm:hidden text-right" },
  { label: "Why not hired" },
  { label: "Contact", className: "max-md:hidden" },
];

function Cell({ column, children }) {
  return <td className={`px-4 py-3 align-top ${COLUMNS[column].className ?? ""}`}>{children}</td>;
}

function Row({ candidate }) {
  const { application } = candidate;
  const blocker = application?.blocker;
  const contact = contactStatus(candidate);
  const hiddenSkills = candidate.skills.length - 3;

  return (
    <tr className="border-t border-line hover:bg-hover">
      <Cell column={0}>
        <p className="font-medium">{candidate.name}</p>
        <p className="text-muted">
          {[candidate.currentTitle, candidate.location].filter(Boolean).join(", ")}
        </p>
        {candidate.totalYears != null && (
          <p className="text-muted tabular-nums">{candidate.totalYears} years</p>
        )}
        <div className="mt-1 md:hidden">
          <Badge tone={contact.tone}>{contact.label}</Badge>
        </div>
      </Cell>
      <Cell column={1}>
        {candidate.skills.slice(0, 3).join(", ")}
        {hiddenSkills > 0 && <span className="text-muted"> and {hiddenSkills} more</span>}
      </Cell>
      <Cell column={2}>
        <p>{application?.jobTitle}</p>
        <p className="text-muted">{formatMonth(application?.appliedAt)}</p>
      </Cell>
      <Cell column={3}>
        <p>{STAGES[application?.stageReached]}</p>
        <p className="text-muted">{OUTCOMES[application?.outcome]}</p>
      </Cell>
      <Cell column={4}>
        <span className="tabular-nums">
          {application?.rating?.toFixed(1) ?? <span className="text-muted">None</span>}
        </span>
      </Cell>
      <Cell column={5}>
        {blocker ? (
          <div className="max-w-sm">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium">
              {BLOCKERS[blocker.type]}
              {!blocker.confirmed && <Badge tone="warn">Needs checking</Badge>}
            </p>
            <p className="line-clamp-2 text-muted">{blocker.detail}</p>
          </div>
        ) : (
          <span className="text-muted">{OUTCOMES[application?.outcome] ?? "No applications"}</span>
        )}
      </Cell>
      <Cell column={6}>
        <Badge tone={contact.tone}>{contact.label}</Badge>
      </Cell>
    </tr>
  );
}

function LoadingRow() {
  return (
    <tr className="border-t border-line">
      {COLUMNS.map((column, index) => (
        <Cell key={column.label} column={index}>
          <Skeleton className="mb-2 h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </Cell>
      ))}
    </tr>
  );
}

export function CandidatesTable({ candidates, isLoading, isUpdating }) {
  return (
    <table aria-busy={isLoading || isUpdating} className="w-full text-left">
      <thead>
        <tr className="text-xs text-muted">
          {COLUMNS.map((column) => (
            <th key={column.label} scope="col" className={`px-4 py-2.5 font-medium ${column.className ?? ""}`}>
              {column.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className={isUpdating ? "opacity-60" : ""}>
        {isLoading
          ? Array.from({ length: 8 }, (_, index) => <LoadingRow key={index} />)
          : candidates.map((candidate) => <Row key={candidate._id} candidate={candidate} />)}
      </tbody>
    </table>
  );
}

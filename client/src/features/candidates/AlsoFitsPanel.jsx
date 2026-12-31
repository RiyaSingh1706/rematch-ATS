import { Link } from "react-router";
import { Button } from "../../components/Button.jsx";
import { Panel } from "../../components/Panel.jsx";
import { Skeleton } from "../../components/States.jsx";
import { formatDateTime } from "../../lib/format.js";
import { WORK_MODES } from "../../lib/labels.js";
import { BlockerBadge, ConfidenceBadge } from "../matches/MatchBadges.jsx";
import { isChecking, useCheckRoles, useRoleMatches } from "./queries.js";

function RoleFit({ item: { role, fit, confidence, blockerCheck, missing } }) {
  return (
    <li className="flex items-start justify-between gap-4 border-t border-line py-3 first:border-t-0 first:pt-0">
      <div>
        <Link to={`/roles/${role._id}/matches`} className="font-semibold hover:underline">{role.title}</Link>
        <p className="text-muted">{[role.location, WORK_MODES[role.workMode]].filter(Boolean).join(", ")}</p>
        <p className="mt-1 flex flex-wrap items-center gap-2">
          <BlockerBadge status={blockerCheck.status} />
          {blockerCheck.reason}
        </p>
        <p className="text-muted">
          {missing.length ? `Not found in the resume: ${missing.join(", ")}` : "Something in the resume supports every must-have."}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-2xl font-semibold tabular-nums"><span className="sr-only">Fit </span>{fit}</p>
        <ConfidenceBadge level={confidence} />
      </div>
    </li>
  );
}

function Result({ check, items }) {
  if (check.status === "failed") return <p role="alert" className="text-danger">The check did not work. {check.error?.message}</p>;
  if (!check.rolesChecked) return <p className="text-muted">There was no open role to compare with.</p>;
  return (
    <>
      {items.length ? (
        <ul>{items.map((item) => <RoleFit key={item.role._id} item={item} />)}</ul>
      ) : (
        <p>None of the open roles fits well. A good fit is 60 or more.</p>
      )}
      {check.aiFailed && <p className="mt-2 text-warn">AI could not check the proof this time, so these are first guesses.</p>}
      <p className="mt-2 text-muted">
        {check.rolesChecked === 1 ? "1 open role" : `${check.rolesChecked} open roles`} checked, {formatDateTime(check.checkedAt)}
        {check.startedBy === "application_closed" && ", because their application was closed"}
      </p>
    </>
  );
}

/** The match the other way around: which open roles fit this person? */
export function AlsoFitsPanel({ candidateId }) {
  const { data, error, isPending } = useRoleMatches(candidateId);
  const start = useCheckRoles(candidateId);
  if (isPending) return <Skeleton className="h-32 rounded-xl" />;

  function renderContent() {
    if (!data) return <p role="alert" className="text-danger">{error.message}</p>;
    if (data.excludedReason) return <p className="text-muted">Not matched with any role now: {data.excludedReason.toLowerCase()}.</p>;
    if (isChecking(data)) return <p role="status" className="text-muted">Comparing them with the open roles. This can take a minute.</p>;
    return (
      <>
        {data.check ? <Result {...data} /> : <p className="text-muted">See which of the open roles fit this person.</p>}
        <Button className="mt-3" disabled={start.isPending} onClick={() => start.mutate()}>
          {data.check ? "Check again" : "Check open roles"}
        </Button>
        {start.isError && <p role="alert" className="mt-2 text-danger">{start.error.message}</p>}
      </>
    );
  }

  return <Panel title="Also fits">{renderContent()}</Panel>;
}

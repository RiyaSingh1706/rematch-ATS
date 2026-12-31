import { Fragment } from "react";
import { Link } from "react-router";

/** Names with links, separated by commas. */
export function People({ ids, report }) {
  const byId = new Map(report.people.map((person) => [person._id, person]));
  if (!ids.length) return "nobody";
  return ids.map((id, i) => (
    <Fragment key={id}>
      {i > 0 && ", "}
      <Link to={`/candidates/${id}`} className="underline decoration-dotted underline-offset-4 hover:decoration-solid">
        {byId.get(id).name}
      </Link>
    </Fragment>
  ));
}

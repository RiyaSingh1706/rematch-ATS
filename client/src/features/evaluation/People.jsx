import { Fragment } from "react";
import { Link } from "react-router";

/** Names separated by commas. Each one opens what the grader saw. */
export function People({ ids, report }) {
  const byId = new Map(report.people.map((person) => [person._id, person]));
  if (!ids.length) return "nobody";
  return ids.map((id, i) => {
    const { name, roleKey, number } = byId.get(id);
    return (
      <Fragment key={id}>
        {i > 0 && ", "}
        <Link to={`/evaluation/grade/${roleKey}?person=${number}`} className="underline decoration-dotted underline-offset-4 hover:decoration-solid">
          {name}
        </Link>
      </Fragment>
    );
  });
}

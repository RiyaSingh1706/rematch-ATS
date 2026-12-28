import { useState } from "react";
import { Link, useParams } from "react-router";
import { BackLink } from "../components/BackLink.jsx";
import { Badge } from "../components/Badge.jsx";
import { buttonStyles } from "../components/buttonStyles.js";
import { ErrorState, Skeleton } from "../components/States.jsx";
import { PasteStep } from "../features/roles/PasteStep.jsx";
import { useParseRole, useRole } from "../features/roles/queries.js";
import { RoleEditor } from "../features/roles/RoleEditor.jsx";
import { ROLE_STATUSES } from "../lib/labels.js";

function Header({ title, children }) {
  return (
    <>
      <title>{`${title} · Rematch`}</title>
      <BackLink to="/roles">All roles</BackLink>
      <header className="mt-4 mb-6 flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        {children}
      </header>
    </>
  );
}

export function NewRolePage() {
  const parse = useParseRole();
  const [isByHand, setIsByHand] = useState(false);

  return (
    <>
      <Header title="New role" />
      {parse.data || isByHand ? (
        <RoleEditor role={parse.data} />
      ) : (
        <PasteStep parse={parse} onSkip={() => setIsByHand(true)} />
      )}
    </>
  );
}

export function RolePage() {
  const { id } = useParams();
  const { data, error, isPending, refetch } = useRole(id);

  if (data) {
    return (
      <>
        <Header title={data.title}>
          <Badge tone={data.status === "open" ? "accent" : "neutral"}>{ROLE_STATUSES[data.status]}</Badge>
          {data.status !== "draft" && (
            <Link to={`/roles/${data._id}/matches`} className={`${buttonStyles()} ml-auto`}>
              See matches
            </Link>
          )}
        </Header>
        <RoleEditor key={data._id} role={data} />
      </>
    );
  }
  return (
    <>
      <Header title="Role" />
      {isPending ? (
        <Skeleton className="h-96 rounded-xl" />
      ) : (
        <ErrorState title="This role could not be loaded" error={error} onRetry={() => refetch()} />
      )}
    </>
  );
}

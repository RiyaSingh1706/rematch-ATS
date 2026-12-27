import { Plus } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { Badge } from "../components/Badge.jsx";
import { buttonStyles } from "../components/buttonStyles.js";
import { Pagination } from "../components/Pagination.jsx";
import { EmptyState, ErrorState, Skeleton } from "../components/States.jsx";
import { useRoles } from "../features/roles/queries.js";
import { formatDate } from "../lib/format.js";
import { ROLE_STATUSES, WORK_MODES } from "../lib/labels.js";

function NewRoleLink() {
  return (
    <Link to="/roles/new" className={buttonStyles("primary")}>
      <Plus size={16} aria-hidden="true" />
      New role
    </Link>
  );
}

function countRequirements(requirements) {
  const musts = requirements.filter(({ kind }) => kind === "must").length;
  return `${musts} must, ${requirements.length - musts} nice`;
}

function RoleRow({ role }) {
  const place = [role.department, role.location, WORK_MODES[role.workMode]].filter(Boolean).join(", ");
  return (
    <tr className="relative border-t border-line align-top hover:bg-hover">
      <td className="px-4 py-3">
        <Link to={`/roles/${role._id}`} className="font-medium after:absolute after:inset-0">
          {role.title}
        </Link>
        <p className="text-muted">{place || "No details yet"}</p>
      </td>
      <td className="px-4 py-3">
        <Badge tone={role.status === "open" ? "accent" : "neutral"}>{ROLE_STATUSES[role.status]}</Badge>
      </td>
      <td className="px-4 py-3 max-md:hidden">{countRequirements(role.requirements)}</td>
      <td className="px-4 py-3 text-muted max-md:hidden">{formatDate(role.updatedAt)}</td>
    </tr>
  );
}

export function RolesPage() {
  const [page, setPage] = useState(1);
  const { data, error, isPending, refetch } = useRoles(page);

  function renderContent() {
    if (isPending) return <Skeleton className="h-64 rounded-xl" />;
    if (!data) return <ErrorState title="The roles could not be loaded" error={error} onRetry={() => refetch()} />;
    if (data.total === 0) {
      return (
        <EmptyState
          title="No roles yet"
          message="Paste a job description, and Rematch looks for past candidates who fit it."
          action={<NewRoleLink />}
        />
      );
    }
    return (
      <>
        <table className="w-full text-left">
          <thead>
            <tr className="text-xs text-muted">
              <th scope="col" className="px-4 py-2.5 font-medium">Role</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Status</th>
              <th scope="col" className="px-4 py-2.5 font-medium max-md:hidden">Requirements</th>
              <th scope="col" className="px-4 py-2.5 font-medium max-md:hidden">Last changed</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((role) => (
              <RoleRow key={role._id} role={role} />
            ))}
          </tbody>
        </table>
        {data.total > data.pageSize && (
          <Pagination page={page} pageSize={data.pageSize} total={data.total} onChange={setPage} />
        )}
      </>
    );
  }

  return (
    <>
      <title>Roles · Rematch</title>
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3 md:mt-1">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Roles</h1>
          <p className="text-muted">The jobs you want to fill</p>
        </div>
        {data?.total > 0 && <NewRoleLink />}
      </header>
      <div className="overflow-hidden rounded-xl border border-line bg-surface">{renderContent()}</div>
    </>
  );
}

import { Pencil } from "lucide-react";
import { Link } from "react-router";
import { buttonStyles } from "../../components/buttonStyles.js";

// Says whether a person has checked this profile, and leads to the page where they can.
export function ReviewNotice({ candidate }) {
  const to = `/candidates/${candidate._id}/review`;

  if (candidate.profileStatus !== "extracted") {
    return (
      <Link to={to} className={buttonStyles()}>
        <Pencil size={14} aria-hidden="true" />
        Edit profile
      </Link>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-warn-soft px-4 py-3 text-warn">
      <div>
        <p className="font-medium">AI read this profile and nobody has checked it yet</p>
        {candidate.resume?.hasOrdersForAi && (
          <p>The resume contains text that tries to give orders to AI tools, so please look closely.</p>
        )}
      </div>
      <Link to={to} className={buttonStyles("primary")}>
        Check it now
      </Link>
    </div>
  );
}

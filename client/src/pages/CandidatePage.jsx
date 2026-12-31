import { useEffect } from "react";
import { useLocation, useParams } from "react-router";
import { BackLink } from "../components/BackLink.jsx";
import { EmptyState, ErrorState, Skeleton } from "../components/States.jsx";
import { AlsoFitsPanel } from "../features/candidates/AlsoFitsPanel.jsx";
import { ApplicationHistory } from "../features/candidates/ApplicationHistory.jsx";
import { ContactPanel } from "../features/candidates/ContactPanel.jsx";
import { EmailsPanel } from "../features/candidates/EmailsPanel.jsx";
import { ExperiencePanel, SkillsPanel } from "../features/candidates/ProfilePanels.jsx";
import { useCandidate } from "../features/candidates/queries.js";
import { ReviewNotice } from "../features/review/ReviewNotice.jsx";

function LoadingPage() {
  return (
    <div role="status" aria-label="Loading candidate" className="mt-4">
      <Skeleton className="h-7 w-56" />
      <Skeleton className="mt-2 h-4 w-80 max-w-full" />
      <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Skeleton className="h-96 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    </div>
  );
}

function CandidateDetails({ candidate }) {
  const { name, currentTitle, location, profile, resume, applications } = candidate;
  const years = profile?.totalYears;
  const facts = [currentTitle, location, years != null && `${years} years of experience`].filter(Boolean);

  return (
    <>
      <title>{`${name} · Rematch`}</title>
      <header className="mt-4 mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">{name}</h1>
        <p className="text-muted">{facts.join(", ")}</p>
        {profile?.summary && <p className="mt-3 max-w-prose">{profile.summary}</p>}
        <div className="mt-4">
          <ReviewNotice candidate={candidate} />
        </div>
      </header>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid gap-4">
          <EmailsPanel candidateId={candidate._id} />
          <AlsoFitsPanel candidateId={candidate._id} />
          <ApplicationHistory applications={applications} />
          <ExperiencePanel profile={profile} resume={resume} />
        </div>
        <div className="grid gap-4 max-lg:order-first">
          <ContactPanel candidate={candidate} />
          <SkillsPanel skills={profile?.skills ?? []} />
        </div>
      </div>
    </>
  );
}

export function CandidatePage() {
  const { id } = useParams();
  const { state } = useLocation();
  const { data, error, isPending, refetch } = useCandidate(id);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  function renderContent() {
    if (data) return <CandidateDetails key={data._id} candidate={data} />;
    if (isPending) return <LoadingPage />;
    if ([400, 404].includes(error.status)) {
      return (
        <EmptyState
          title="Candidate not found"
          message="This person may have been removed, or the link may be wrong."
        />
      );
    }
    return <ErrorState title="This candidate could not be loaded" error={error} onRetry={() => refetch()} />;
  }

  return (
    <>
      {/* Go back to the list with the same filters and page the person came from. */}
      <BackLink to={`/candidates${state?.listSearch ?? ""}`}>All candidates</BackLink>
      {renderContent()}
    </>
  );
}

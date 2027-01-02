import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { BackLink } from "../components/BackLink.jsx";
import { Button } from "../components/Button.jsx";
import { buttonStyles } from "../components/buttonStyles.js";
import { ErrorState, Skeleton } from "../components/States.jsx";
import { GradingRule } from "../features/evaluation/GradingRule.jsx";
import { PersonToGrade } from "../features/evaluation/PersonToGrade.jsx";
import { useGradingProgress, usePeopleToGrade, useSaveGrade } from "../features/evaluation/queries.js";
import { RoleToGrade } from "../features/evaluation/RoleToGrade.jsx";
import { GRADES } from "../lib/labels.js";

const MEANING = {
  3: "I would interview them first",
  2: "Worth an interview",
  1: "Only if there is nobody better",
  0: "Not for this role",
};
const BUTTONS = [3, 2, 1, 0];

function GradeButtons({ grade, isLocked, onGrade }) {
  return (
    <div role="group" aria-label="Grade" className="grid grid-cols-2 gap-2 xl:grid-cols-4">
      {BUTTONS.map((value) => (
        <button
          key={value}
          type="button"
          aria-pressed={grade === value}
          disabled={isLocked}
          onClick={() => onGrade(value)}
          className={`rounded-lg border px-3 py-2 text-left disabled:cursor-not-allowed disabled:opacity-60 ${
            grade === value ? "border-accent bg-accent-soft text-accent" : "border-control bg-surface enabled:hover:bg-hover"
          }`}
        >
          <span className="font-semibold">{value} {GRADES[value]}</span>
          <span className="block text-xs">{MEANING[value]}</span>
        </button>
      ))}
    </div>
  );
}

function Overview({ items, index, onGo }) {
  return (
    <div role="group" aria-label="All people" className="flex flex-wrap gap-1">
      {items.map(({ candidateId, number, grade }, i) => (
        <button
          key={candidateId}
          type="button"
          aria-current={i === index}
          aria-label={`Person ${number}, ${grade == null ? "not graded" : `grade ${grade}`}`}
          onClick={() => onGo(i)}
          className={`size-8 rounded text-xs tabular-nums ${grade == null ? "border border-control" : "bg-accent-soft text-accent"} ${
            i === index ? "outline-2 outline-offset-1 outline-accent" : ""
          }`}
        >
          {number}
        </button>
      ))}
    </div>
  );
}

function WhatIsNext({ roleKey }) {
  const { data } = useGradingProgress();
  if (!data) return null;
  const next = data.roles.find(({ key, graded, total }) => key !== roleKey && graded < total);
  return (
    <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-accent-soft px-4 py-3 text-accent">
      Everyone is graded for this role.
      <Link to={next ? `/evaluation/grade/${next.key}` : "/evaluation"} className={buttonStyles("primary")}>
        {next ? `Next: ${next.title}` : "Back to the evaluation"}
      </Link>
    </div>
  );
}

function Grading({ roleKey, role, items, isLocked }) {
  const firstOpen = items.findIndex(({ grade }) => grade == null);
  const [search] = useSearchParams(); // ?person=12 comes from a name on the evaluation page
  const asked = items.findIndex(({ number }) => number === Number(search.get("person")));
  const [index, setIndex] = useState(asked >= 0 ? asked : Math.max(firstOpen, 0));
  const save = useSaveGrade(roleKey);
  const person = items[index];
  const last = items.length - 1;

  function grade(value) {
    if (isLocked) return;
    save.mutate({ candidateId: person.candidateId, grade: value, before: person.grade });
    setIndex(Math.min(index + 1, last));
  }

  // Keys 0 to 3 give a grade, and the arrows go back and forward.
  useEffect(() => {
    function handleKey(event) {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      if (/^[0-3]$/.test(event.key)) grade(Number(event.key));
      else if (event.key === "ArrowLeft") setIndex(Math.max(index - 1, 0));
      else if (event.key === "ArrowRight") setIndex(Math.min(index + 1, last));
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  });

  return (
    <div className="grid gap-4">
      {isLocked && (
        <p role="status" className="rounded-xl bg-warn-soft px-4 py-3 text-warn">
          The comparison has started, so the grades can not change any more.
        </p>
      )}
      {!isLocked && firstOpen === -1 && <WhatIsNext roleKey={roleKey} />}
      <div className="grid items-start gap-4 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <div className="grid gap-4 lg:sticky lg:top-4">
          <GradingRule />
          <RoleToGrade role={role} />
          <Overview items={items} index={index} onGo={setIndex} />
        </div>
        <div className="rounded-xl border border-line bg-surface p-4 md:p-5">
          <GradeButtons grade={person.grade} isLocked={isLocked} onGrade={grade} />
          {save.isError && <p role="alert" className="mt-2 text-danger">Not saved. {save.error.message}</p>}
          <div className="mt-3 mb-5 flex items-center gap-2 border-b border-line pb-4">
            <Button disabled={index === 0} onClick={() => setIndex(index - 1)}>Back</Button>
            <Button disabled={index === last} onClick={() => setIndex(index + 1)}>Next</Button>
            <span className="text-muted max-sm:hidden">Or press 0, 1, 2 or 3. The arrow keys go back and forward.</span>
          </div>
          <PersonToGrade key={person.candidateId} person={person} />
        </div>
      </div>
    </div>
  );
}

/** Grades 20 people for one role, one at a time, before anybody has seen a result. */
export function GradingPage() {
  const { roleKey } = useParams();
  const { data, error, isPending, refetch } = usePeopleToGrade(roleKey);

  function renderContent() {
    if (isPending) return <Skeleton className="h-96 rounded-xl" />;
    if (!data) return <ErrorState title="These people could not be loaded" error={error} onRetry={() => refetch()} />;
    return <Grading key={roleKey} roleKey={roleKey} {...data} />;
  }

  return (
    <>
      <title>{`Grade: ${data?.role.title ?? "role"} · Rematch`}</title>
      <BackLink to="/evaluation">Evaluation</BackLink>
      <header className="mt-4 mb-4">
        <h1 className="text-xl font-semibold tracking-tight">Can they do this job?</h1>
        <p className="text-muted">Look at the work and the years. All of these people are made up.</p>
      </header>
      {renderContent()}
    </>
  );
}

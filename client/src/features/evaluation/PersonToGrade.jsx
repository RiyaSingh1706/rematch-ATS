import { formatMonth } from "../../lib/format.js";
import { BLOCKERS, OUTCOMES, STAGES } from "../../lib/labels.js";

function LastTime({ last }) {
  const { jobTitle, appliedAt, stageReached, outcome, rating, notes, blocker } = last;
  return (
    <section>
      <h3 className="font-semibold">What happened last time</h3>
      <p>
        Applied for {jobTitle}, {formatMonth(appliedAt)}. Got to: {STAGES[stageReached].toLowerCase()}. Outcome:{" "}
        {OUTCOMES[outcome].toLowerCase()}. {rating ? `Interview rating ${rating.toFixed(1)} of 5.` : "No interview rating."}
      </p>
      {blocker && (
        <p className="mt-1">
          {BLOCKERS[blocker.type]}: {blocker.detail}
          {!blocker.confirmed && <span className="text-muted"> (AI suggested this reason, nobody confirmed it)</span>}
        </p>
      )}
      {notes && <p className="mt-1 text-muted">Interviewer: {notes}</p>}
    </section>
  );
}

/** Everything the grader may know. No name, no college and no score, so none of them can change a grade. */
export function PersonToGrade({ person }) {
  const { number, currentTitle, location, yearsNow, summary, skills, experience, lastTime } = person;
  return (
    <article className="grid gap-4">
      <header>
        <h2 className="text-base font-semibold">Person {number}: {currentTitle}</h2>
        <p className="text-muted">{location}, about {yearsNow} years of experience</p>
      </header>
      <p className="max-w-prose">{summary}</p>
      <section>
        <h3 className="font-semibold">Work</h3>
        <ol className="grid gap-3">
          {experience.map(({ title, start, end, highlights }) => (
            <li key={start}>
              <p>{title} <span className="text-muted">{formatMonth(start)} to {end ? formatMonth(end) : "present"}</span></p>
              <ul className="max-w-prose list-disc pl-5 marker:text-muted">
                {highlights.map((line) => <li key={line}>{line}</li>)}
              </ul>
            </li>
          ))}
        </ol>
      </section>
      <section>
        <h3 className="font-semibold">Skills they list</h3>
        <p className="max-w-prose">{skills.join(", ")}</p>
      </section>
      <LastTime last={lastTime} />
    </article>
  );
}

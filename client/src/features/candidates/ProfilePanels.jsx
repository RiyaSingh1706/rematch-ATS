import { Panel } from "../../components/Panel.jsx";
import { formatMonth } from "../../lib/format.js";

export function SkillsPanel({ skills }) {
  return (
    <Panel title="Skills">
      {skills.length === 0 ? (
        <p className="text-muted">No skills recorded yet.</p>
      ) : (
        <ul className="flex flex-wrap gap-1.5">
          {skills.map((skill) => (
            <li key={skill.canonical} className="rounded-md bg-hover px-2 py-1">
              {skill.name}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function formatPeriod({ start, end }) {
  if (!start) return end ? `Until ${formatMonth(end)}` : "Dates not given";
  return `${formatMonth(start)} to ${end ? formatMonth(end) : "present"}`;
}

export function ExperiencePanel({ profile, resume }) {
  const { experience = [], education = [] } = profile ?? {};

  return (
    <Panel title="Experience">
      {experience.length === 0 && <p className="text-muted">No work history recorded yet.</p>}
      <ol className="grid gap-5">
        {experience.map((job) => (
          <li key={`${job.title}-${job.company}-${job.start}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <h3 className="font-semibold">
                {job.title}, {job.company}
              </h3>
              <p className="text-muted">{formatPeriod(job)}</p>
            </div>
            <ul className="mt-1 max-w-prose list-disc pl-5 marker:text-muted">
              {job.highlights.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
      {education.length > 0 && (
        <div className="mt-5">
          <h3 className="font-semibold">Education</h3>
          {education.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      )}
      {resume?.rawText && (
        <details className="mt-5 border-t border-line pt-4">
          <summary className="cursor-pointer font-medium text-accent">Show the original resume text</summary>
          <pre className="mt-3 max-w-prose font-sans whitespace-pre-wrap">{resume.rawText}</pre>
        </details>
      )}
    </Panel>
  );
}

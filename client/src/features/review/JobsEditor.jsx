import { Plus, Trash2 } from "lucide-react";
import { Button } from "../../components/Button.jsx";
import { TextArea, TextField } from "../../components/Field.jsx";
import { Panel } from "../../components/Panel.jsx";
import { EMPTY_JOB, withKey } from "./draft.js";

const MONTH = { type: "month", pattern: "\\d{4}-\\d{2}", placeholder: "2024-03", min: "1960-01" };

export function JobsEditor({ jobs, onChange }) {
  const update = (key, field) => (value) =>
    onChange(jobs.map((job) => (job.key === key ? { ...job, [field]: value } : job)));

  return (
    <Panel title="Experience">
      <ol className="grid gap-6">
        {jobs.map((job, index) => (
          <li key={job.key}>
            <fieldset className="grid gap-3 sm:grid-cols-2">
              <legend className="sr-only">Job {index + 1}</legend>
              <TextField label="Job title" required maxLength={120} value={job.title} onChange={update(job.key, "title")} />
              <TextField label="Company" required maxLength={120} value={job.company} onChange={update(job.key, "company")} />
              <TextField label="Start" {...MONTH} value={job.start} onChange={update(job.key, "start")} />
              <TextField
                label="End (empty if current)"
                {...MONTH}
                min={job.start || MONTH.min}
                value={job.end}
                onChange={update(job.key, "end")}
              />
              <div className="sm:col-span-2">
                <TextArea label="What they did, one per line" rows={4} value={job.highlights} onChange={update(job.key, "highlights")} />
              </div>
            </fieldset>
            <Button className="mt-3" onClick={() => onChange(jobs.filter((other) => other !== job))}>
              <Trash2 size={14} aria-hidden="true" />
              Remove this job
            </Button>
          </li>
        ))}
      </ol>
      <Button className={jobs.length ? "mt-6" : ""} onClick={() => onChange([...jobs, withKey(EMPTY_JOB)])}>
        <Plus size={16} aria-hidden="true" />
        Add a job
      </Button>
    </Panel>
  );
}

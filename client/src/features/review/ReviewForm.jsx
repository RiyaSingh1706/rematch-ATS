import { useState } from "react";
import { useNavigate } from "react-router";
import { Button } from "../../components/Button.jsx";
import { TextArea, TextField } from "../../components/Field.jsx";
import { Panel } from "../../components/Panel.jsx";
import { useUpdateCandidate } from "../candidates/queries.js";
import { toChanges, toDraft } from "./draft.js";
import { JobsEditor } from "./JobsEditor.jsx";
import { ResumeText } from "./ResumeText.jsx";
import { SkillsEditor } from "./SkillsEditor.jsx";

export function ReviewForm({ candidate }) {
  const [draft, setDraft] = useState(() => toDraft(candidate));
  const [activeSkill, setActiveSkill] = useState(null);
  const mutation = useUpdateCandidate(candidate._id);
  const navigate = useNavigate();

  const resumeText = candidate.resume?.rawText;
  const profilePage = `/candidates/${candidate._id}`;
  const change = (field) => (value) => setDraft((current) => ({ ...current, [field]: value }));

  function save(event) {
    event.preventDefault();
    mutation.mutate(toChanges(draft), { onSuccess: () => navigate(profilePage) });
  }

  return (
    <div className={`grid items-start gap-4 ${resumeText ? "lg:grid-cols-2" : "max-w-3xl"}`}>
      {resumeText && <ResumeText text={resumeText} quote={activeSkill?.quote} />}
      <form onSubmit={save} className="grid gap-4">
        <Panel title="Person">
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField label="Name" required maxLength={120} value={draft.name} onChange={change("name")} />
            <TextField label="Email" type="email" required value={draft.email} onChange={change("email")} />
            <TextField label="Current title" maxLength={120} value={draft.currentTitle} onChange={change("currentTitle")} />
            <TextField label="City" maxLength={120} value={draft.location} onChange={change("location")} />
            <TextField label="Phone" maxLength={40} value={draft.phone} onChange={change("phone")} />
            <TextField
              label="Years of experience"
              type="number"
              min={0}
              max={60}
              step={0.1}
              value={draft.totalYears}
              onChange={change("totalYears")}
            />
            <div className="sm:col-span-2">
              <TextArea label="Summary" maxLength={600} value={draft.summary} onChange={change("summary")} />
            </div>
          </div>
        </Panel>
        <SkillsEditor
          skills={draft.skills}
          onChange={change("skills")}
          activeKey={activeSkill?.key}
          onSelect={setActiveSkill}
          hasResume={Boolean(resumeText)}
        />
        <JobsEditor jobs={draft.jobs} onChange={change("jobs")} />
        <Panel title="Education">
          <TextArea label="One degree per line" value={draft.education} onChange={change("education")} />
        </Panel>
        <div className="sticky bottom-0 -mx-1 border-t border-line bg-page px-1 py-3">
          {mutation.isError && (
            <p role="alert" className="mb-2 text-danger">
              Not saved. {mutation.error.message}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant="primary" disabled={mutation.isPending}>
              {mutation.isPending ? "Saving" : "Save as checked"}
            </Button>
            <Button disabled={mutation.isPending} onClick={() => navigate(profilePage)}>
              Cancel
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}

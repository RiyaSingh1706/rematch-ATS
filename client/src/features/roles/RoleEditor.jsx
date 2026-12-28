import { useState } from "react";
import { useNavigate } from "react-router";
import { Button } from "../../components/Button.jsx";
import { TextArea, TextField } from "../../components/Field.jsx";
import { Panel } from "../../components/Panel.jsx";
import { Select } from "../../components/Select.jsx";
import { WORK_MODES } from "../../lib/labels.js";
import { useCloseRole, useDeleteRole, useSaveRole } from "./queries.js";
import { RequirementsEditor } from "./RequirementsEditor.jsx";
import { toForm, toRoleChanges } from "./roleForm.js";
import { RoleWarnings } from "./RoleWarnings.jsx";

const ANY_MODE = { "": "Not given", ...WORK_MODES };

/** Edits a role. "role" is a saved role, a draft that AI has just read, or empty for a new one. */
export function RoleEditor({ role }) {
  const [form, setForm] = useState(() => toForm(role));
  const [saved, setSaved] = useState(role?._id ? role : null);
  const save = useSaveRole();
  const close = useCloseRole(saved?._id);
  const remove = useDeleteRole(saved?._id);
  const navigate = useNavigate();

  const status = saved?.status ?? "draft";
  const isBusy = save.isPending || close.isPending || remove.isPending;
  const error = save.error ?? close.error ?? remove.error;
  const change = (field) => (value) => setForm((current) => ({ ...current, [field]: value }));
  const field = (name) => ({ value: form[name], onChange: change(name) });

  // The server may have merged two spellings of a skill, so the form shows what was really saved.
  function show(result) {
    setSaved(result);
    setForm(toForm(result));
  }

  function handleSaved(result, isPublished) {
    show(result);
    // Publishing starts a match, so go and watch it.
    if (isPublished) navigate(`/roles/${result._id}/matches`, { replace: !role?._id });
    else if (!role?._id) navigate(`/roles/${result._id}`, { replace: true });
  }

  function handleSubmit(event) {
    event.preventDefault();
    const publish = event.nativeEvent.submitter?.value === "publish";
    close.reset();
    remove.reset();
    save.mutate(
      { id: saved?._id, changes: toRoleChanges(form), publish },
      { onSuccess: (result) => handleSaved(result, publish), onError: (failure) => failure.savedRole && show(failure.savedRole) },
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4">
      <RoleWarnings warnings={saved?.warnings ?? role?.warnings} />
      <Panel title="Details">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <TextField label="Job title" required maxLength={120} {...field("title")} />
          </div>
          <TextField label="Team" maxLength={120} {...field("department")} />
          <TextField label="City" maxLength={120} {...field("location")} />
          <div className="grid gap-1">
            <span className="font-medium">Work mode</span>
            <Select label="Work mode" options={ANY_MODE} {...field("workMode")} />
          </div>
          <TextField label="Minimum years" type="number" min={0} max={60} step={0.5} {...field("minYears")} />
          <TextField
            label="Maximum years"
            type="number"
            min={form.minYears || 0}
            max={60}
            step={0.5}
            {...field("maxYears")}
          />
          <TextField label="Currency" placeholder="INR" minLength={3} maxLength={3} {...field("currency")} />
          <TextField label="Minimum pay a year" type="number" min={1} step="any" {...field("compMin")} />
          <TextField label="Maximum pay a year" type="number" min={form.compMin || 1} step="any" {...field("compMax")} />
        </div>
      </Panel>
      <RequirementsEditor requirements={form.requirements} onChange={change("requirements")} />
      <Panel title="Job description">
        <TextArea label="The original text" rows={10} maxLength={20000} {...field("description")} />
      </Panel>
      <div className="sticky bottom-0 border-t border-line bg-page py-3">
        {error && (
          <p role="alert" className="mb-2 text-danger">
            {error.savedRole ? "Saved, but not published." : "Not saved."} {error.message}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          {status !== "open" && (
            <Button type="submit" value="publish" variant="primary" disabled={isBusy}>
              {status === "closed" ? "Save and open again" : "Save and publish"}
            </Button>
          )}
          <Button type="submit" value="save" variant={status === "open" ? "primary" : "plain"} disabled={isBusy}>
            {status === "draft" ? "Save draft" : "Save"}
          </Button>
          {status === "open" && (
            <Button disabled={isBusy} onClick={() => close.mutate(undefined, { onSuccess: setSaved })}>
              Close this role
            </Button>
          )}
          {saved && status === "draft" && (
            <Button
              disabled={isBusy}
              onClick={() => remove.mutate(undefined, { onSuccess: () => navigate("/roles") })}
            >
              Delete draft
            </Button>
          )}
          {save.isSuccess && !isBusy && (
            <p role="status" className="text-muted">
              {status === "open" ? "Saved. This role is open." : "Saved."}
            </p>
          )}
        </div>
      </div>
    </form>
  );
}

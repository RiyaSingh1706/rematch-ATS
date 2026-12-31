import { Check, CircleDashed, LoaderCircle, TriangleAlert } from "lucide-react";
import { Button } from "../../components/Button.jsx";
import { Panel } from "../../components/Panel.jsx";

const ICONS = {
  passed: { icon: Check, color: "text-accent", label: "Passed" },
  failed: { icon: TriangleAlert, color: "text-warn", label: "Failed" },
  busy: { icon: LoaderCircle, color: "text-muted animate-spin motion-reduce:animate-none", label: "Running" },
  waiting: { icon: CircleDashed, color: "text-muted", label: "Not done yet" },
};

function CheckLine({ status, title, issues = [], children }) {
  const { icon: Icon, color, label } = ICONS[status];
  return (
    <li className="grid grid-cols-[1rem_1fr] gap-x-2.5">
      <Icon size={16} role="img" aria-label={label} className={`mt-0.5 ${color}`} />
      <div className="min-w-0">
        <p className="font-medium">{title}</p>
        {children && <p className="text-muted">{children}</p>}
        {issues.length > 0 && (
          <ul className="mt-1 grid gap-1">
            {issues.map(({ text }) => (
              <li key={text} className="rounded-lg bg-warn-soft px-2.5 py-1.5 break-words text-warn">
                {text}
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}

/** What each check found. Both have to pass before anyone can approve the email. */
export function ChecksPanel({ message, hasChanges, recheck }) {
  const { state, status, work, checks, problem, body, version } = message;
  const rules = checks.issues.filter(({ kind }) => kind === "rule");
  const claims = checks.issues.filter(({ kind }) => kind === "claim");
  const hasPassed = checks.passed;

  function factsStatus() {
    if (hasPassed) return "passed";
    if (work === "checking") return "busy";
    return claims.length ? "failed" : "waiting";
  }

  if (hasChanges) {
    return (
      <Panel title="Checks">
        <p className="text-muted">Save your changes, and both checks run again.</p>
      </Panel>
    );
  }
  return (
    <Panel title="Checks">
      <div aria-live="polite">
        {work === "writing" ? (
          <p className="text-muted">They run by themselves when the email is written.</p>
        ) : (
          <ul className="grid gap-3">
            <CheckLine status={rules.length || !body ? "failed" : "passed"} title="Rules" issues={rules}>
              Length, promises, old results, pressure and links
            </CheckLine>
            <CheckLine status={factsStatus()} title="Facts" issues={claims}>
              {rules.length ? "AI checks this after the rules are fine." : "Everything it says is in the list below"}
            </CheckLine>
          </ul>
        )}
        {status === "draft" && problem?.message && (
          <p className="mt-3 rounded-lg bg-warn-soft px-3 py-2 text-warn">
            {work ? "AI is busy. We try again by ourselves, so you can leave this page." : problem.message}
          </p>
        )}
      </div>
      {state === "stuck" && body && (
        <Button className="mt-3" disabled={recheck.isPending} onClick={() => recheck.mutate({ version })}>
          Check again
        </Button>
      )}
    </Panel>
  );
}

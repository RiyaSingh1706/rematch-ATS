import { Panel } from "../../components/Panel.jsx";

/** The question for the grader, written down before the grading started. It has no numbers on purpose: the grader decides. */
export function GradingRule() {
  return (
    <Panel title="Can this person do this job?">
      <ol className="grid list-decimal gap-1 pl-5 marker:text-muted">
        <li><strong>Work:</strong> which must-haves did they really do? It may be there in other words.</li>
        <li><strong>List:</strong> a skill that is only in the list is a claim, not work.</li>
        <li><strong>Years:</strong> do they fit the role?</li>
      </ol>
      <p className="mt-3 text-muted">Nice-to-haves only help to choose between good people. How much each thing counts is up to you.</p>
    </Panel>
  );
}

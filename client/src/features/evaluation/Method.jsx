import { Panel } from "../../components/Panel.jsx";

/** How the test works and what it can not show. */
export function Method({ notReadByAi, hasEarlier }) {
  return (
    <Panel title="How we tested, and the limits">
      <ul className="grid max-w-prose list-disc gap-1.5 pl-5 marker:text-muted">
        <li>30 people were set aside when the data was made. No weight or limit was ever tuned on them.</li>
        <li>One person graded all 30 for 5 roles, from 0 to 3, without names or scores. Grade 2 or 3 counts as right.</li>
        {hasEarlier && (
          <li>
            <strong>The grading was done twice.</strong> Round 1 looked at skills only. Round 2 also counts years and history. The same person
            graded the same 30 people after seeing the round 1 results, so round 2 is weaker proof. New people would be a better test.
          </li>
        )}
        <li>
          <strong>We chose the score after seeing these results.</strong> So they explain the choice, but they can not prove that it is the best one.
          That needs new people.
        </li>
        <li>After this test we also lowered skills that are only listed, without work that shows them. Here they still count as they did in both rounds.</li>
        <li>Every way of ranking sorts the same 30 people. AI reads all of them here, while a normal match reads only the best 15.</li>
        <li>Who may be contacted is not part of this test. Years are counted up to 23 December 2026, so the result does not drift.</li>
        <li><strong>All people are made up.</strong> Their resumes are cleaner than real ones, so real results would be lower.</li>
        <li>The set is small: one person more or less in a top 5 moves the average Precision@5 by 0.04. Small differences mean nothing.</li>
        <li>The grades are the opinion of one person who also built this app. A second grader would make them stronger.</li>
        {notReadByAi > 0 && <li>AI gave no complete answer for {notReadByAi} of 150 pairs. Those were compared by skill name.</li>}
      </ul>
    </Panel>
  );
}

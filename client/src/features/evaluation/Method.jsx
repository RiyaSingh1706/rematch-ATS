import { Panel } from "../../components/Panel.jsx";

/** How the test works and what it can not show. */
export function Method({ notReadByAi }) {
  return (
    <Panel title="How we tested, and the limits">
      <ul className="grid max-w-prose list-disc gap-1.5 pl-5 marker:text-muted">
        <li>100 new people, 20 for each of 5 roles. They were made after the score was finished, and the score was not changed for them.</li>
        <li>The question for the grader, the rankings and the main measure (NDCG@10) were decided before the grading.</li>
        <li>One person graded everyone from 0 to 3, without names or scores. Grade 2 or 3 counts as right.</li>
        <li>
          <strong>The grader looked at proof and years, and so does our score.</strong> That helps our score, because a search does not know
          this question.
        </li>
        <li><strong>All people are made up.</strong> Their resumes are cleaner than real ones, so real results would be lower.</li>
        <li>The set is small: one person more or less in a top 5 moves the average Precision@5 by 0.04. Small differences mean nothing.</li>
        <li>The grades are the opinion of one person who also built this app. A second grader would make them stronger.</li>
        <li>AI reads all 20 people of a role here, while a normal match reads only the best 15. The search step is not part of this test.</li>
        <li>The advice about contacting somebody is not part of this test. Years are counted up to 23 December 2026, so the result does not drift.</li>
        {notReadByAi > 0 && <li>AI gave no complete answer for {notReadByAi} of 100 people. Those were compared by skill name.</li>}
      </ul>
    </Panel>
  );
}

import { useState } from "react";
import { Link } from "react-router";
import { Button } from "../../components/Button.jsx";
import { Modal } from "../../components/Modal.jsx";
import { Panel } from "../../components/Panel.jsx";

function StartModal({ start, onClose }) {
  return (
    <Modal title="Start the comparison?" onClose={onClose}>
      <p className="mt-3">
        Your grades are locked from this moment. Otherwise somebody could change them after seeing the results, and the numbers would prove nothing.
      </p>
      {start.isError && <p role="alert" className="mt-2 text-danger">{start.error.message}</p>}
      <div className="mt-4 flex gap-2">
        <Button variant="primary" disabled={start.isPending} onClick={() => start.mutate(undefined, { onSuccess: onClose })}>
          Lock grades and start
        </Button>
        <Button onClick={onClose}>Not yet</Button>
      </div>
    </Modal>
  );
}

/** Before the first result: how far the grading is, and the start button once it is complete. */
export function GradingStatus({ progress, start }) {
  const [isAsking, setIsAsking] = useState(false);
  const { roles, graded, total } = progress;
  return (
    <Panel title="First, grade the people yourself">
      <p className="max-w-prose">
        For each of the 5 roles you grade 20 new people from 0 to 3. No name and no score is shown. The results stay hidden until all {total}{" "}
        grades are there, so they can not influence you. This result stays, good or bad.
      </p>
      <ul className="mt-4">
        {roles.map(({ key, title, graded: done, total: all }) => (
          <li key={key} className="border-t border-line">
            <Link to={`/evaluation/grade/${key}`} className="flex items-baseline justify-between gap-4 py-2.5 hover:underline">
              <span className="font-medium">{title}</span>
              <span className="text-muted tabular-nums">{done === all ? "Done" : `${done} of ${all}`}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button variant="primary" disabled={graded < total} onClick={() => setIsAsking(true)}>Compare the rankings</Button>
        <span className="text-muted tabular-nums">{graded} of {total} graded</span>
      </div>
      {isAsking && <StartModal start={start} onClose={() => setIsAsking(false)} />}
    </Panel>
  );
}

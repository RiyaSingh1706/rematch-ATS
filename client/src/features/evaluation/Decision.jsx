import { Panel } from "../../components/Panel.jsx";
import { CURRENT, FIRST_IDEA, showNumber } from "./methods.js";

/** What we changed because of this test, in a few sentences. The numbers come from the saved results. */
export function Decision({ report, earlier }) {
  const rounds = [earlier && { name: "Round 1", methods: earlier.methods }, { name: earlier ? "Round 2" : "This test", methods: report.methods }];
  const ndcg = (methods, key) => showNumber(methods.find((method) => method.key === key)?.ndcg10);
  return (
    <Panel title="What we learned, and what we changed">
      <div className="grid max-w-prose gap-2">
        <p>
          <strong>First idea:</strong> put history into the score. A good old interview moved people up, and an old reason moved them down.
        </p>
        <p>
          <strong>What happened:</strong> the order got worse. The people who were graded best stood lower in the list.
        </p>
        <ul className="list-disc pl-5 tabular-nums marker:text-muted">
          {rounds.filter(Boolean).map(({ name, methods }) => (
            <li key={name}>{name}: NDCG@10 was {ndcg(methods, FIRST_IDEA)} with history, and {ndcg(methods, CURRENT)} with skills only.</li>
          ))}
        </ul>
        <p>
          <strong>Now:</strong> skills, experience and similar work decide the order. History answers another question: should we contact this
          person again, and why now? It stands beside the score, and this test did not measure it.
        </p>
      </div>
    </Panel>
  );
}

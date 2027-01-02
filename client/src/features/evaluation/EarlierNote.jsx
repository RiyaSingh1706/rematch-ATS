import { showNumber } from "./methods.js";

/** One short note about rounds 1 and 2. Their people are not in this test, so the numbers can not be compared with it. */
export function EarlierNote({ earlier }) {
  if (!earlier.length) return null;
  const numbers = earlier.map(({ round, ndcg10 }) => `${showNumber(ndcg10.full)} against ${showNumber(ndcg10.skills_only)} in round ${round}`);
  return (
    <p className="max-w-prose px-1 text-muted">
      This is round 3. In {earlier.length > 1 ? "two earlier rounds" : "an earlier round"} with other people, old interviews were part of the score, and that ranked worse than
      skills alone (NDCG@10 {numbers.join(", ")}). So we took them out, and tested the new score here with new people.
    </p>
  );
}

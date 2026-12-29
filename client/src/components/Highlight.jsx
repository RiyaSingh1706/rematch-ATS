import { toPattern } from "../lib/textPattern.js";

// Marks the parts of the text that match any of the words.
export function Highlight({ text, words }) {
  if (!text || words.length === 0) return text;
  const pattern = new RegExp(`(${words.map(toPattern).join("|")})`, "gi");

  // With one capture group, split puts every match at an odd position.
  return text.split(pattern).map((part, index) =>
    index % 2 ? (
      <mark key={index} className="rounded-xs bg-match text-ink">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}

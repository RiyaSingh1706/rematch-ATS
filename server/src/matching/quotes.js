// Resumes use many kinds of quotes, dashes and line breaks. These should not make a true quote look false.
function normalise(text) {
  return text
    .normalize("NFKC")
    .replace(/[\u2018\u2019\u201B]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2010-\u2015\u2212]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/** True when the quote really is in the source. This is how we catch things the AI made up. */
export function isInSource(source, quote) {
  const wanted = normalise(quote ?? "");
  return wanted.length > 0 && normalise(source).includes(wanted);
}

/** The first line that has this name as a whole word, so "Java" does not match "JavaScript". */
export function findLineWith(source, name) {
  const escaped = normalise(name).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (!escaped) return null;
  const word = new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}+#])`, "u");
  return source.split("\n").find((line) => word.test(normalise(line)))?.trim() ?? null;
}

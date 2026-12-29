const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// A quote can have other line breaks, quote marks or dashes than the resume. It is still the same text.
export const toPattern = (text) =>
  escapeRegex(text.trim())
    .replace(/\s+/g, "\\s+")
    .replace(/['\u2018\u2019\u201B]/g, "['\u2018\u2019\u201B]")
    .replace(/["\u201C\u201D]/g, '["\u201C\u201D]')
    .replace(/[-\u2010-\u2015\u2212]/g, "[-\u2010-\u2015\u2212]");

/** True when the text has this quote, so we can show it there. */
export const hasQuote = (text, quote) => Boolean(text && quote?.trim()) && new RegExp(toPattern(quote), "i").test(text);

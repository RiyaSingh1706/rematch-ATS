import { randomUUID } from "node:crypto";
import { findLineWith, isInSource } from "../matching/quotes.js";
import { canonicalSkill } from "../matching/skills.js";

const NUMBER_WORDS = [
  "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve",
];

// The AI writes "18 LPA" as 1800000 and "90k" as 90000, so only the digits before the zeros can be compared.
function isNumberInText(text, number) {
  const digits = String(number).replace(".", "").replace(/0+$/, "");
  if (!digits) return false;
  const numbers = text.replace(/(\d)[.,](?=\d)/g, "$1").match(/\d+/g) ?? [];
  if (numbers.some((found) => found.replace(/0+$/, "") === digits)) return true;
  const word = NUMBER_WORDS[number];
  return Boolean(word) && new RegExp(`\\b${word}\\b`, "i").test(text);
}

/** Gives every requirement an id and one skill name, and keeps each skill once. */
export function cleanRequirements(requirements) {
  const seen = new Set();
  return requirements.flatMap(({ id, label, skill, kind, weight }) => {
    const canonical = skill ? canonicalSkill(skill) : undefined;
    const key = canonical ?? label.toLowerCase();
    if (seen.has(key)) return [];
    seen.add(key);
    return [{ id: id ?? randomUUID(), label, canonical, kind, weight }];
  });
}

/** Turns the AI answer into a draft role. Anything that the job description does not say is left out. */
export function buildRoleDraft(answer, text) {
  const onlyIfReal = (value) => (isInSource(text, value) ? value.trim() : undefined);
  const onlyIfWritten = (number) => (number != null && isNumberInText(text, number) ? number : undefined);
  const inOrder = (min, max) => (min != null && max != null && min > max ? [max, min] : [min, max]);

  const [minYears, maxYears] = inOrder(onlyIfWritten(answer.min_years), onlyIfWritten(answer.max_years));
  const [compMin, compMax] = inOrder(onlyIfWritten(answer.pay_min), onlyIfWritten(answer.pay_max));
  const hasPay = compMin != null || compMax != null;
  const real = answer.requirements.filter(
    ({ quote, skill }) => isInSource(text, quote) || (skill && findLineWith(text, skill)),
  );

  return {
    title: answer.title?.trim() || undefined,
    department: onlyIfReal(answer.department),
    location: onlyIfReal(answer.location),
    workMode: answer.work_mode,
    minYears,
    maxYears,
    compMin,
    compMax,
    currency: hasPay && /^[a-z]{3}$/i.test(answer.currency ?? "") ? answer.currency.toUpperCase() : undefined,
    description: text,
    requirements: cleanRequirements(real.map((item) => ({ ...item, label: item.label.trim() }))),
  };
}

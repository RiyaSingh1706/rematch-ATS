import { isInSource } from "../matching/quotes.js";

const FIRST_EMAIL_WORDS = 130;
const FOLLOW_UP_WORDS = 70;
const SUBJECT_LETTERS = 80;

// The first group says what is wrong. Each pattern should be hard to hit by accident,
// and the AI checker looks for everything that these patterns do not know.
const NEVER_SAY = [
  [
    "promises something",
    [
      /\b(reserved|guaranteed?|secured|promised?)\b.{0,40}\b(interview|offer|job|role|position|place|spot|slot)\b/i,
      /\b(scheduled|booked|confirmed|arranged)\b.{0,40}\binterview\b/i,
      /\binterview\b.{0,25}\b(reserved|guaranteed|secured|confirmed|scheduled|booked|arranged|promised|waiting for you)\b/i,
      /\b(offer|job|role|position|place|spot|slot) (is|will be|has been) (already )?(reserved|guaranteed|secured|yours|waiting for you)\b/i,
      /\byou(['\u2019]ve| have| are|['\u2019]re)( already)?( been)? (hired|selected|shortlisted|chosen)\b/i,
      /\b(offer you|hire you|give you) (a|an|the|this) (job|role|position|interview)\b/i,
    ],
  ],
  [
    "talks about how the earlier application ended",
    [
      /\b(you|your|we)\b.{0,30}\brejected\b/i,
      /\brejection\b/i,
      /\bunsuccessful\b/i,
      /\b(runner[- ]up|second choice|close second|silver medal(l?ist)?)\b/i,
      /\b(not|didn['\u2019]t|did not|weren['\u2019]t|were not) (get|getting|be|been|being)? ?(selected|chosen|hired|moved forward)\b/i,
      /\b(turned you down|passed on you|did not hire you|didn['\u2019]t hire you|went with someone else)\b/i,
    ],
  ],
  [
    "talks about ratings, scores or interviewers",
    [
      /\byour (interview |overall |match |fit )?(ratings?|scores?|ranking|rank)\b/i,
      /\byou (scored|ranked|rated|were rated|were ranked)\b/i,
      /\binterviewers?\b/i,
      /\binterview (notes?|feedback|panel|performance|results?)\b/i,
    ],
  ],
  [
    "compares them with other people",
    [
      /\b(other|another) (candidates?|applicants?)\b/i,
      /\b(top|best|strongest|ideal|perfect) (candidates?|applicants?)\b/i,
      /\b(better|stronger) than (the )?(others|other|most|everyone)\b/i,
      /\bstood out (from|among)\b/i,
    ],
  ],
  [
    "makes it sound urgent",
    [
      /\burgent(ly)?\b/i,
      /\b(act|reply|respond|apply) (now|fast|quickly|immediately|today)\b/i,
      /\b(last|final) chance\b/i,
      /\blimited (time|places|spots|slots)\b/i,
      /\bonly (a few|\w+) (places|spots|slots|days|hours)\b/i,
      /\b(hurry|asap|as soon as possible|don['\u2019]t miss|before it['\u2019]?s too late|closing soon|filling fast)\b/i,
    ],
  ],
];

const PLACEHOLDER = /\{\{|\}\}|\[[^\]\n]{1,60}\]|<[^>\n]{1,60}>|\bX{3,}\b/;
const LINK = /\bhttps?:\/\/|\bwww\.|\b[\w-]+\.(com|org|co)\b/i;

export const wordLimit = (step) => (step === 1 ? FIRST_EMAIL_WORDS : FOLLOW_UP_WORDS);

export const countWords = (text) => text.trim().split(/\s+/).filter(Boolean).length;

/** The first check, in plain code. Returns the problems as sentences, and an empty list when all is well. */
export function findRuleProblems({ step, subject, body, facts }) {
  const everything = `${subject}\n${body}`;
  const problems = [];

  if (!subject.trim()) problems.push("The subject is empty.");
  if (subject.length > SUBJECT_LETTERS) problems.push(`The subject is longer than ${SUBJECT_LETTERS} letters.`);
  if (!body.trim()) return [...problems, "The email is empty."];

  const words = countWords(body);
  if (words >= wordLimit(step)) problems.push(`It has ${words} words. Keep it under ${wordLimit(step)}.`);

  for (const { mention } of facts) {
    if (mention && !isInSource(everything, mention)) problems.push(`It does not say "${mention}".`);
  }
  // Line breaks must not hide a sentence from the patterns.
  const oneLine = everything.replace(/\s+/g, " ");
  for (const [what, patterns] of NEVER_SAY) {
    const found = patterns.map((pattern) => oneLine.match(pattern)?.[0]).find(Boolean);
    if (found) problems.push(`It ${what}: "${found}".`);
  }
  const placeholder = everything.match(PLACEHOLDER)?.[0];
  if (placeholder) problems.push(`Something still has to be filled in: "${placeholder}".`);
  if (LINK.test(everything)) problems.push("It has a link. Take it out. The opt-out link is added by itself.");
  return problems;
}

/**
 * The second check: what AI says about each claim. "Supported" counts only when it names a fact we really
 * gave it. Returns the problems, and the ids of the facts that the email uses.
 */
export function judgeClaims(claims, facts) {
  const known = new Set(facts.map(({ id }) => id));
  const isReal = ({ supported, fact_id }) => supported && known.has(fact_id);
  return {
    problems: claims.filter((claim) => !isReal(claim)).map(({ claim }) => `This is not in the facts: "${claim}".`),
    factsUsed: [...new Set(claims.filter(isReal).map(({ fact_id }) => fact_id))].sort(),
  };
}

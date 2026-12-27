const MANY_MUSTS = 8;

// Words that can shut people out because of age, gender, origin, health or family.
const RISKY_WORDS = [
  /\b(young|youthful|recent graduates? only|digital natives?|not older than|(below|under) \d{2} years( of age| old)?)\b/gi,
  /\b(salesm[ae]n|manpower|chairm[ae]n|(fe)?male (candidates?|only|preferred)|(he|she) (will|must|should))\b/gi,
  /\b(native (english )?speakers?|mother tongue)\b/gi,
  /\b(able[- ]bodied|physically fit|no disabilit(y|ies))\b/gi,
  /\b(unmarried|marital status|no (kids|children))\b/gi,
];

const findRiskyWords = (text) => [
  ...new Set(RISKY_WORDS.flatMap((pattern) => text.match(pattern) ?? []).map((words) => words.toLowerCase())),
];

/** Things to look at before a role is published. They warn, and never stop anyone. */
export function getRoleWarnings({ description = "", requirements }) {
  const musts = requirements.filter((requirement) => requirement.kind === "must").length;
  const risky = findRiskyWords([description, ...requirements.map(({ label }) => label)].join("\n"));

  return [
    musts === 0 && {
      code: "NO_MUSTS",
      message: "There are no must-haves, so almost everyone will look like a good match.",
    },
    musts > MANY_MUSTS && {
      code: "MANY_MUSTS",
      message: `There are ${musts} must-haves. With more than ${MANY_MUSTS}, good people drop out over small things.`,
    },
    risky.length > 0 && {
      code: "RISKY_WORDS",
      message: `Some words may shut people out unfairly: ${risky.join(", ")}.`,
    },
  ].filter(Boolean);
}

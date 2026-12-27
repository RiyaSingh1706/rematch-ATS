import { describe, expect, test } from "vitest";
import { buildRoleDraft, cleanRequirements } from "../src/services/roleDraft.js";
import { getRoleWarnings } from "../src/services/roleWarnings.js";

const TEXT = `Senior Frontend Engineer, Pune. Hybrid.
At least three years of experience. Pay: 18 to 24.5 LPA.
You need strong ReactJS. Jest is a plus.`;

const REACT = { label: "Strong React", skill: "ReactJS", kind: "must", weight: 3, quote: "strong ReactJS" };
const ANSWER = {
  is_job_description: true,
  title: "Senior Frontend Engineer",
  department: null,
  location: "Pune",
  work_mode: "hybrid",
  min_years: 3,
  max_years: null,
  pay_min: 1800000,
  pay_max: 2450000,
  currency: "inr",
  requirements: [REACT],
};
const build = (changes, text = TEXT) => buildRoleDraft({ ...ANSWER, ...changes }, text);

describe("buildRoleDraft", () => {
  test("keeps what the text says", () => {
    const draft = build();
    expect(draft).toMatchObject({ minYears: 3, compMin: 1800000, compMax: 2450000, currency: "INR", location: "Pune" });
    expect(draft.requirements[0]).toMatchObject({ label: "Strong React", canonical: "react", kind: "must", weight: 3 });
  });

  test("leaves out pay, years and places that the text does not give", () => {
    const draft = build({ pay_min: 3000000, pay_max: null, min_years: 8, location: "Mumbai" });
    expect(draft.compMin).toBeUndefined();
    expect(draft.currency).toBeUndefined();
    expect(draft.minYears).toBeUndefined();
    expect(draft.location).toBeUndefined();
  });

  test("leaves out a requirement that the text does not have", () => {
    expect(build({ requirements: [{ ...REACT, skill: "Kafka", quote: "Kafka in production" }] }).requirements).toEqual([]);
  });

  test("understands pay written in other ways", () => {
    expect(build({ pay_min: 90000, pay_max: 120000 }, "We pay $90k - $120k").compMax).toBe(120000);
    expect(build({ pay_min: 1800000, pay_max: null }, "CTC of 18,00,000 a year").compMin).toBe(1800000);
  });
});

test("two spellings of one skill become one requirement, and ids stay the same", () => {
  const cleaned = cleanRequirements([{ ...REACT, id: "a" }, { ...REACT, id: "b", label: "React.js", skill: "React.js" }]);
  expect(cleaned.map(({ id }) => id)).toEqual(["a"]);
});

describe("getRoleWarnings", () => {
  const codes = (description, musts) =>
    getRoleWarnings({
      description,
      requirements: Array.from({ length: musts }, (_, i) => ({ label: `Skill ${i}`, kind: "must" })),
    }).map(({ code }) => code);

  test("a normal role has no warnings", () => {
    expect(codes(TEXT, 8)).toEqual([]);
  });

  test("warns about no must-haves, and about too many", () => {
    expect(codes(TEXT, 0)).toEqual(["NO_MUSTS"]);
    expect(codes(TEXT, 9)).toEqual(["MANY_MUSTS"]);
  });

  test.each(["a young team member", "He will report to the CTO", "native English speaker", "Male candidates"])(
    "warns about: %s",
    (words) => expect(codes(words, 1)).toEqual(["RISKY_WORDS"]),
  );
});

import { expect, test } from "vitest";
import { findLineWith, isInSource } from "../src/matching/quotes.js";

const RESUME = "Built the team\u2019s dashboard\nin React \u2013 used by 20 people\nSkills: JavaScript, C++";

test("a real quote is found even when spaces, line breaks and quote marks differ", () => {
  expect(isInSource(RESUME, "built the team's  dashboard in react - used by 20 people")).toBe(true);
});

test("a changed or empty quote is not found", () => {
  expect(isInSource(RESUME, "used by 2000 people")).toBe(false);
  expect(isInSource(RESUME, "  ")).toBe(false);
  expect(isInSource(RESUME, null)).toBe(false);
});

test("finds the line with a whole word only", () => {
  expect(findLineWith(RESUME, "JavaScript")).toBe("Skills: JavaScript, C++");
  expect(findLineWith(RESUME, "C++")).toBe("Skills: JavaScript, C++");
  expect(findLineWith(RESUME, "Java")).toBeNull();
  expect(findLineWith(RESUME, "C")).toBeNull();
});

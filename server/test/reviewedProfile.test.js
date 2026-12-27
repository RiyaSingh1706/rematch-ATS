import { expect, test } from "vitest";
import { cleanReviewedProfile } from "../src/services/reviewedProfile.js";

const RESUME = "Built the editor in ReactJS\nSkills: ReactJS, Jest";
const skillsOf = (skills, resume = RESUME) => cleanReviewedProfile({ skills }, resume).skills;

test("a skill that a person adds gets a real line from the resume", () => {
  expect(skillsOf([{ name: "Jest", quote: "" }])).toEqual([
    { name: "Jest", canonical: "jest", quote: "Skills: ReactJS, Jest" },
  ]);
});

test("a skill that the resume does not mention is kept, without a quote", () => {
  expect(skillsOf([{ name: "Figma", quote: "Led design in Figma" }])[0].quote).toBe("");
});

test("two spellings of one skill are saved once", () => {
  expect(skillsOf([{ name: "ReactJS", quote: "Built the editor in ReactJS" }, { name: "React", quote: "" }])).toHaveLength(1);
});

test("works for someone without a resume", () => {
  expect(skillsOf([{ name: "SQL", quote: "" }], undefined)[0]).toEqual({ name: "SQL", canonical: "sql", quote: "" });
});

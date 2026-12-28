import { describe, expect, test } from "vitest";
import { buildBlindText, checkVerdicts } from "../src/matching/evidence.js";
import { buildCandidates } from "../src/seed/buildCandidates.js";

const REQUIREMENTS = [
  { id: "a", label: "React in production", canonical: "react" },
  { id: "b", label: "Works with designers" },
];
const candidate = {
  name: "Asha Rao",
  email: "asha@example.com",
  location: "Pune",
  currentTitle: "Frontend Developer",
  resume: { rawText: "Built the shop in React\nPlanned screens with two designers" },
  profile: {
    summary: "The best developer ever",
    education: ["B.Tech, Lakeview University"],
    experience: [
      { title: "Developer", company: "Quillstack", highlights: ["Planned screens with two designers", "Asha Rao won a prize"] },
    ],
    skills: [{ name: "React", canonical: "react", quote: "Built the shop in React" }],
  },
};
const blindText = buildBlindText(candidate);
const check = (...verdicts) => checkVerdicts(verdicts, { requirements: REQUIREMENTS, candidate, blindText });

describe("what AI may read", () => {
  test("only the work, and nothing about who the person is", () => {
    expect(blindText).toContain("Planned screens with two designers");
    expect(blindText).toContain("Skills: React");
    for (const hidden of ["Asha", "Pune", "Lakeview", "Quillstack", "best developer ever"]) {
      expect(blindText).not.toContain(hidden);
    }
  });

  test("no seed candidate shows their name, email, college or city", () => {
    for (const { candidate: person } of buildCandidates()) {
      const text = buildBlindText(person);
      const college = person.profile.education[0].split(", ")[1];
      for (const hidden of [person.name, person.email, person.phone, college, person.location]) {
        expect(text).not.toContain(hidden);
      }
    }
  });
});

describe("checking what AI said", () => {
  test("a verdict with a real quote counts, also when no skill name matches", () => {
    const [, designers] = check({ requirementId: "b", verdict: "met", quote: "planned screens  with two designers" });
    expect(designers).toMatchObject({ verdict: "met", verified: true, source: "resume" });
  });

  test("a made-up quote does not count", () => {
    const [, designers] = check({ requirementId: "b", verdict: "met", quote: "Led a team of 40 designers" });
    expect(designers).toMatchObject({ verdict: "not_evidenced", quote: "", verified: false });
  });

  test("a made-up quote does not take away a skill that the resume really shows", () => {
    const [react] = check({ requirementId: "a", verdict: "met", quote: "Ten years of React" });
    expect(react).toMatchObject({ verdict: "met", quote: "Built the shop in React", verified: true });
  });

  test("AI can lower a skill that only looked good by its name", () => {
    const [lower] = check({ requirementId: "a", verdict: "adjacent", quote: "Skills: React" });
    expect(lower).toMatchObject({ verdict: "adjacent", verified: true });
    const [, designers] = check({ requirementId: "b", verdict: "adjacent", quote: "Skills: React" });
    expect(designers).toMatchObject({ verdict: "not_evidenced", quote: "" }); // the list says nothing about designers
    const [none] = check({ requirementId: "a", verdict: "not_evidenced", quote: "" });
    expect(none).toMatchObject({ verdict: "not_evidenced", quote: "", verified: false });
  });
});

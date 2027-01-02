import { describe, expect, test } from "vitest";
import { gradeProof } from "../src/matching/proof.js";
import { matchRequirements, requirementScore } from "../src/matching/requirements.js";

const makePerson = ({ work = [], listed = [], list = "SKILLS", summary = "", quotes = {} }) => {
  const line = `${list}: ${listed.join(", ")}`;
  return {
    currentTitle: "Developer",
    resume: { rawText: [summary, ...work, ...Object.values(quotes), line].join("\n") },
    profile: {
      summary,
      experience: [{ title: "Developer", highlights: work }],
      skills: listed.map((name) => ({ name, canonical: name.toLowerCase(), quote: quotes[name] ?? line })),
    },
  };
};
const need = (...names) => names.map((name) => ({ id: name, label: name, canonical: name.toLowerCase(), kind: "must", weight: 1 }));
const grade = (person, requirements, evidence = matchRequirements(requirements, person)) =>
  gradeProof(evidence, { requirements, candidate: person });
const verdictOf = (person, name = "React", evidence) => grade(person, need(name), evidence)[0].verdict;

describe("proof and claims", () => {
  test("lists 10 and shows none: 2.0, lists 5 and shows 3: 3.4, lists and shows 5: 5.0", () => {
    const names = ["React", "Docker", "Redis", "Kafka", "Terraform", "Python", "Figma", "Jest", "GraphQL", "PostgreSQL"];
    const built = (list) => list.map((name) => `Built a product with ${name}`);
    const points = (person) => 10 * requirementScore("must", need(...names), grade(person, need(...names)));
    const five = names.slice(0, 5);
    expect(points(makePerson({ listed: names }))).toBeCloseTo(2);
    expect(points(makePerson({ listed: five, work: built(five.slice(0, 3)) }))).toBeCloseTo(3.4);
    expect(points(makePerson({ listed: five, work: built(five) }))).toBeCloseTo(5);
  });

  test("a related skill counts only when work shows it", () => {
    expect(verdictOf(makePerson({ listed: ["Vue"], work: ["Shipped a portal in Vue"] }))).toBe("adjacent");
    expect(verdictOf(makePerson({ listed: ["Vue"] }))).toBe("not_evidenced");
    expect(verdictOf(makePerson({ listed: ["React", "Vue"], work: ["Shipped a portal in Vue"] }))).toBe("adjacent");
  });

  test("a project outside the jobs is proof, a summary or a short list is not", () => {
    const line = (text, more) => makePerson({ listed: ["React"], quotes: { React: text }, ...more });
    expect(verdictOf(line("Side project: built a chess app in React for my school"))).toBe("met");
    expect(verdictOf(line("Tools: Git, React and Jira"))).toBe("listed");
    expect(verdictOf(line("Expert developer who mastered React", { summary: "Expert developer who mastered React" }))).toBe("listed");
  });

  test("AI can not turn a list into proof, and its real quotes stay", () => {
    const person = makePerson({ listed: ["React", "Docker"], work: ["Moved the shop to components"] });
    const ai = (verdict, quote) => [{ requirementId: "React", verdict, quote, verified: true }];
    expect(verdictOf(person, "React", ai("met", "Moved the shop to components"))).toBe("met");
    expect(verdictOf(person, "React", ai("met", "SKILLS: React, Docker"))).toBe("listed");
    expect(verdictOf(person, "React", ai("adjacent", "SKILLS: React, Docker"))).toBe("listed");
  });
});

import { describe, expect, it } from "vitest";
import { changeIdentity, isIdentityIgnored } from "../src/evaluation/identityCheck.js";
import { compareGroups } from "../src/evaluation/groups.js";
import { scoreKeywords } from "../src/evaluation/keywordSearch.js";
import { METHODS, rankWithEveryMethod } from "../src/evaluation/methods.js";
import { average, falsePositivesAt, ndcgAt, precisionAt, recallAt } from "../src/evaluation/metrics.js";
import { getEvaluationPeople, getPeopleFor, getSearchTexts, listPeopleToGrade } from "../src/evaluation/people.js";
import { buildReport } from "../src/evaluation/report.js";
import { EVALUATION_ROLES } from "../src/evaluation/roles.js";
import { buildCandidates } from "../src/seed/buildCandidates.js";
import { hashText } from "../src/services/candidateText.js";
import { canonicalSkill, skillFamily } from "../src/matching/skills.js";

const grades = new Map([["a", 3], ["b", 0], ["c", 2], ["d", 1], ["e", 2], ["f", 0]]);

describe("metrics", () => {
  it("counts grade 2 and 3 as relevant for Precision@5", () => {
    expect(precisionAt(5, ["a", "b", "c", "d", "e", "f"], grades)).toBe(3 / 5);
    expect(precisionAt(5, ["b", "d", "f", "a", "c"], grades)).toBe(2 / 5);
  });

  it("measures recall against everyone who is relevant", () => {
    expect(recallAt(2, ["a", "b", "c"], grades)).toBe(1 / 3);
    expect(recallAt(10, ["a", "b", "c", "d", "e", "f"], grades)).toBe(1);
    expect(recallAt(10, ["x"], new Map([["x", 1]]))).toBeNull();
  });

  it("gives NDCG 1 for the best order and less for a worse one", () => {
    expect(ndcgAt(10, ["a", "c", "e", "d", "b", "f"], grades)).toBe(1);
    // By hand for the first 2: (0 / 1 + 7 / log2(3)) / (7 / 1 + 3 / log2(3)) = 4.4165 / 8.8928
    expect(ndcgAt(2, ["b", "a"], grades)).toBeCloseTo(0.4966, 4);
    expect(ndcgAt(10, ["x"], new Map([["x", 0]]))).toBeNull();
  });

  it("names the people who should not be in the top", () => {
    expect(falsePositivesAt(4, ["a", "b", "c", "d"], grades)).toEqual(["b", "d"]);
  });

  it("leaves out unknown numbers in an average", () => {
    expect(average([1, null, 0])).toBe(0.5);
    expect(average([null])).toBeNull();
  });
});

describe("keyword search", () => {
  const documents = [
    { id: "react", text: "React developer. React and Redux." },
    { id: "java", text: "Java developer" },
    { id: "none", text: "Cook" },
  ];
  it("puts texts with the rare word first and gives 0 without a shared word", () => {
    const scores = scoreKeywords("React developer", documents);
    expect(scores.get("react")).toBeGreaterThan(scores.get("java"));
    expect(scores.get("java")).toBeGreaterThan(0);
    expect(scores.get("none")).toBe(0);
  });
});

describe("the evaluation set", () => {
  it("has 5 roles with 20 people each", () => {
    expect(EVALUATION_ROLES.map(({ key }) => getPeopleFor(key).length)).toEqual([20, 20, 20, 20, 20]);
    expect(new Set(getEvaluationPeople().map(({ candidate }) => candidate._id)).size).toBe(100);
  });

  // The grades belong to exactly these people. If this fails, the change belongs in a new round.
  it("still has the people who were fixed before the grading", () => {
    expect(hashText(JSON.stringify(getEvaluationPeople())).slice(0, 16)).toBe("c78ba669df45aac9");
  });

  it("has nobody from the normal pool", () => {
    const pool = new Set(buildCandidates().flatMap(({ candidate }) => [candidate._id, candidate.name, candidate.searchText]));
    for (const { candidate } of getEvaluationPeople()) {
      expect([candidate._id, candidate.name, candidate.searchText].some((value) => pool.has(value))).toBe(false);
    }
  });

  it("uses skills that the engine knows", () => {
    for (const { canonical } of EVALUATION_ROLES.flatMap(({ requirements }) => requirements)) {
      expect(canonicalSkill(canonical)).toBe(canonical);
      expect(skillFamily(canonical)).not.toBeNull();
    }
  });

  it("shows the grader no name, contact details, college or score", () => {
    const text = JSON.stringify(listPeopleToGrade("backend"));
    for (const { candidate } of getPeopleFor("backend")) {
      for (const secret of [candidate.name, candidate.email, candidate.phone, candidate.profile.education[0].split(", ")[1]]) {
        expect(text).not.toContain(secret);
      }
    }
    expect(Object.keys(listPeopleToGrade("backend")[0])).not.toContain("fit");
  });

  it("keeps the same order every time, and does not show how the people were made", () => {
    const order = listPeopleToGrade("backend").map(({ candidateId }) => candidateId);
    expect(listPeopleToGrade("backend").map(({ candidateId }) => candidateId)).toEqual(order);
    expect(order).not.toEqual(getPeopleFor("backend").map(({ candidate }) => candidate._id));
  });
});

// Made-up similarities and grades. They only test that the sums work, and say nothing about the engine.
const texts = getSearchTexts();
function rankRole(role, n) {
  const people = getPeopleFor(role.key);
  return {
    role,
    people,
    grades: new Map(people.map(({ candidate }, i) => [candidate._id, (i + n) % 4])),
    ...rankWithEveryMethod({
      role,
      people,
      similarity: new Map(people.map(({ candidate }, i) => [candidate._id, 0.6 + ((i * 7 + n) % 30) / 200])),
      keywords: scoreKeywords(role.title, texts),
      evidence: new Map(),
    }),
    identityChanges: 0,
  };
}

describe("the comparison", () => {
  const report = buildReport(EVALUATION_ROLES.map(rankRole));

  it("ranks everyone once with every method", () => {
    const { orders } = rankRole(EVALUATION_ROLES[0], 0);
    expect(Object.keys(orders).sort()).toEqual([...METHODS].sort());
    for (const order of Object.values(orders)) expect(new Set(order).size).toBe(20);
  });

  it("gives the same report every time", () => {
    expect(buildReport(EVALUATION_ROLES.map(rankRole))).toEqual(report);
  });

  it("gets another fingerprint when one grade changes", () => {
    const ranked = EVALUATION_ROLES.map(rankRole);
    const [[id, grade]] = ranked[0].grades;
    ranked[0].grades.set(id, (grade + 1) % 4);
    expect(buildReport(ranked).fingerprint).not.toBe(report.fingerprint);
  });

  it("lists only real mistakes, with the number the grader saw", () => {
    for (const { kind, rank, grade } of report.mistakes) {
      if (kind === "missed") expect(grade >= 2 && rank > 10).toBe(true);
      else expect(grade <= 1 && rank <= 5).toBe(true);
    }
    const [{ _id, roleKey, number }] = report.people;
    expect(listPeopleToGrade(roleKey).find(({ candidateId }) => candidateId === _id).number).toBe(number);
  });

  it("compares groups with shares that add up to 1", () => {
    const people = getEvaluationPeople();
    for (const { groups } of compareGroups(people, [people.slice(0, 10).map(({ candidate }) => candidate._id)])) {
      expect(groups.reduce((sum, { everyone }) => sum + everyone, 0)).toBeCloseTo(1);
      expect(groups.reduce((sum, { top }) => sum + top, 0)).toBeCloseTo(1);
    }
  });
});

describe("name and college", () => {
  it("really are different after the change", () => {
    const { candidate } = getEvaluationPeople()[0];
    const other = changeIdentity(candidate);
    expect(other.resume.rawText).not.toContain(candidate.name);
    expect(other.profile.education).not.toEqual(candidate.profile.education);
  });

  it("change no score for anyone in any role", () => {
    for (const role of EVALUATION_ROLES) {
      for (const person of getPeopleFor(role.key)) expect(isIdentityIgnored(person, { role, sem: 0.5 })).toBe(true);
    }
  });
});

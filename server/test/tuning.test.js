import { describe, expect, test } from "vitest";
import { explainFit } from "../../client/src/features/matches/points.js";
import { rankMatches } from "../../client/src/features/matches/rankMatches.js";
import { DEFAULT_PERCENTS, moveSlider, toPercents, toWeights } from "../../client/src/features/matches/weights.js";
import { suggestChange } from "../src/matching/feedback.js";
import { calculateFit, DEFAULT_WEIGHTS } from "../src/matching/finalFit.js";
import { rerank } from "../src/matching/rerank.js";
import { createRandom } from "../src/seed/random.js";

const total = (percents) => Object.values(percents).reduce((sum, value) => sum + value, 0);

function makeMatch(id, changes = {}) {
  return {
    _id: id,
    candidateId: id,
    candidate: { _id: id },
    readByAi: true,
    scores: { must: 1, nice: 1, exp: 1, sem: 1, past: 1 },
    blockerCheck: { status: "resolved" },
    decision: "new",
    ...changes,
  };
}

describe("ranking again with other weights", () => {
  const strongSkills = makeMatch("a", { scores: { must: 1, nice: 1, exp: 0.5, sem: 1, past: 0.2 } });
  const rightYears = makeMatch("b", { scores: { must: 0.7, nice: 0.7, exp: 1, sem: 1, past: 1 } });
  const order = (weights) => rerank([strongSkills, rightYears], weights).map(({ candidateId }) => candidateId);

  test("the order follows the weights", () => {
    expect(order({ must: 0.7, nice: 0.1, exp: 0.1, sem: 0.1 })).toEqual(["a", "b"]);
    expect(order({ must: 0, nice: 0, exp: 1, sem: 0 })).toEqual(["b", "a"]);
  });

  test("the browser and the server always get the same score and the same order", () => {
    const random = createRandom(6);
    const score = () => random.int(0, 1000) / 1000;
    const people = Array.from({ length: 400 }, (_, i) =>
      makeMatch(`p${String(i).padStart(3, "0")}`, {
        readByAi: i % 4 === 0,
        scores: { must: score(), nice: score(), exp: score(), sem: score(), past: i % 3 ? score() : null },
        blockerCheck: { status: random.pick(["resolved", "uncertain", "still_applies"]) },
      }),
    );
    const list = [
      DEFAULT_PERCENTS,
      { must: 0, nice: 0, exp: 0, sem: 100 },
      { must: 33, nice: 17, exp: 9, sem: 41 },
    ];
    for (const percents of list) {
      const weights = toWeights(percents);
      const inBrowser = rankMatches(people, weights).map(({ _id, fit, rank }) => [_id, fit, rank]);
      const onServer = rerank(people, weights).map(({ _id, fit, rank }) => [_id, fit, rank]);
      expect(inBrowser).toEqual(onServer);
    }
  });

  test("the points add up to the score", () => {
    const match = makeMatch("a", {
      scores: { must: 0.9, nice: 0.5, exp: 1, sem: 0.7, past: 0.825 },
      blockerCheck: { status: "uncertain" },
    });
    const { parts, fit } = explainFit(match, DEFAULT_WEIGHTS);
    expect(Math.round(parts.reduce((sum, { points }) => sum + points, 0))).toBe(84);
    expect(fit).toBe(84);
    expect(calculateFit(match.scores, DEFAULT_WEIGHTS)).toBe(84);
  });
});

test("two people with the same skills are equal, whatever happened last time", () => {
  const people = [
    makeMatch("a", { scores: { must: 1, nice: 1, exp: 1, sem: 1, past: 0.1 }, blockerCheck: { status: "still_applies" } }),
    makeMatch("b"),
  ];
  expect(rankMatches(people, DEFAULT_WEIGHTS).map(({ fit }) => fit)).toEqual([100, 100]);
});

describe("sliders", () => {
  test("they always add up to 100", () => {
    for (const part of Object.keys(DEFAULT_PERCENTS)) {
      for (let value = 0; value <= 100; value++) {
        const moved = moveSlider(DEFAULT_PERCENTS, part, value);
        expect(total(moved)).toBe(100);
        expect(moved[part]).toBe(value);
        expect(Math.min(...Object.values(moved))).toBeGreaterThanOrEqual(0);
      }
    }
  });

  test("the others keep their proportions, or share equally when they are all 0", () => {
    expect(moveSlider({ must: 40, nice: 20, exp: 20, sem: 20 }, "sem", 0)).toEqual({ must: 50, nice: 25, exp: 25, sem: 0 });
    const onlyWork = { must: 0, nice: 0, exp: 0, sem: 100 };
    expect(moveSlider(onlyWork, "sem", 70)).toEqual({ must: 10, nice: 10, exp: 10, sem: 70 });
  });

  test("saving and loading gives the same percents", () => {
    const percents = { must: 50, nice: 17, exp: 20, sem: 13 };
    expect(toPercents(toWeights(percents))).toEqual(percents);
    expect(toPercents(DEFAULT_WEIGHTS)).toEqual(DEFAULT_PERCENTS);
    expect(toPercents({ must: 0.4, nice: 0.1, exp: 0.15, sem: 0.1, past: 0.25 })).toEqual(DEFAULT_PERCENTS);
  });
});

describe("advice from dismissed people", () => {
  const role = {
    minYears: 4,
    maxYears: 8,
    requirements: [
      { id: "r1", label: "React", kind: "must", weight: 3 },
      { id: "r2", label: "Jest", kind: "nice", weight: 2 },
    ],
  };
  const evidence = (react, jest) => [
    { requirementId: "r1", verdict: react },
    { requirementId: "r2", verdict: jest },
  ];
  const dismissed = (dismissReason, changes) =>
    makeMatch("x", { decision: "dismissed", dismissReason, evidence: evidence("met", "met"), yearsNow: 6, ...changes });
  const kept = makeMatch("k", { evidence: evidence("met", "met"), yearsNow: 6 });
  const advise = (matches, changes) => suggestChange({ matches, role: { ...role, ...changes }, weights: DEFAULT_WEIGHTS });
  const three = (match) => [match, match, match, kept];

  test("two people, or many different reasons, are not a pattern", () => {
    expect(advise([dismissed("too_senior"), dismissed("too_senior")])).toBeNull();
    const mixed = ["too_senior", "location", "in_contact", "other"].flatMap((reason) => [dismissed(reason), dismissed(reason)]);
    expect(advise([...mixed, dismissed("too_senior")])).toBeNull();
  });

  test("too senior: years count more, or the range changes when it did not catch them", () => {
    const senior = three(dismissed("too_senior", { yearsNow: 12 }));
    expect(advise(senior)).toEqual({ reason: "too_senior", count: 3, type: "weight", part: "exp", to: 0.3 });
    expect(advise(senior, { maxYears: null })).toMatchObject({ type: "years", limit: "maxYears", current: null, from: 12 });
    expect(advise(three(dismissed("too_senior", { yearsNow: 7 })))).toMatchObject({ type: "years", current: 8, to: 7 });
  });

  test("the same advice stops once it was followed", () => {
    const weights = { must: 0.45, nice: 0.12, exp: 0.3, sem: 0.13 };
    const matches = three(dismissed("too_senior", { yearsNow: 12 }));
    expect(suggestChange({ matches, role, weights })).toBeNull();
  });

  test("wrong skills: the skill they miss and others have should count more", () => {
    const matches = three(dismissed("wrong_skills", { evidence: evidence("met", "not_evidenced") }));
    expect(advise(matches)).toMatchObject({ type: "requirement", requirementId: "r2", change: "make_must" });
  });

  test("wrong skills: without one clear skill, all must-haves count more", () => {
    const weak = dismissed("wrong_skills", { scores: { must: 0.4 }, evidence: evidence("not_evidenced", "met") });
    expect(advise(three(weak))).toMatchObject({ type: "weight", part: "must", to: 0.63 });
    expect(advise(three(dismissed("wrong_skills")))).toBeNull();
  });

  test("no weight can help with someone's location", () => {
    expect(advise(three(dismissed("location")))).toBeNull();
  });
});

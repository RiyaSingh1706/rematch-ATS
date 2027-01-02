import { describe, expect, test } from "vitest";
import { checkBlocker } from "../src/matching/blockerCheck.js";
import { rateConfidence } from "../src/matching/confidence.js";
import { findExclusion } from "../src/matching/eligibility.js";
import { estimateYearsNow, experienceScore } from "../src/matching/experience.js";
import { calculateFirstFit } from "../src/evaluation/firstScore.js";
import { calculateFit } from "../src/matching/finalFit.js";
import { fuseRankings } from "../src/matching/fusion.js";
import { latestApplication, pastScore } from "../src/matching/pastSignal.js";
import { matchRequirements, requirementScore, takeFirstLook } from "../src/matching/requirements.js";
import { scoreCandidate } from "../src/matching/scoreCandidate.js";
import { cosineSimilarity, semanticScore } from "../src/matching/semantic.js";
import { buildCandidates, REFERENCE_DATE } from "../src/seed/buildCandidates.js";

const NOW = new Date("2026-12-27T00:00:00Z");
const daysAgo = (days) => new Date(NOW - days * 24 * 60 * 60 * 1000);

describe("who may be in the ranking", () => {
  const exclusion = (candidate, applications = []) =>
    findExclusion({ candidate, applications, roleId: "role-1", now: NOW });

  test.each([
    ["do_not_contact", { doNotContact: true }],
    ["consent_withdrawn", { consent: { status: "withdrawn" } }],
    ["consent_expired", { consent: { status: "granted", expiresAt: daysAgo(1) } }],
    ["recently_contacted", { lastContactedAt: daysAgo(89) }],
    ["conduct", {}, [{ outcome: "rejected", blocker: { type: "conduct" } }, { outcome: "stalled" }]],
    ["already_hired", {}, [{ outcome: "hired" }]],
    ["in_process", {}, [{ outcome: "active" }]],
    ["same_role", {}, [{ outcome: "rejected", jobId: "role-1" }]],
  ])("%s is left out", (reason, candidate, applications) => {
    expect(exclusion(candidate, applications)).toBe(reason);
  });

  test("everyone else may take part", () => {
    const candidate = { consent: { status: "granted", expiresAt: daysAgo(-1) }, lastContactedAt: daysAgo(90) };
    expect(exclusion(candidate, [{ outcome: "rejected", jobId: "role-2" }])).toBeNull();
    expect(exclusion({ consent: { status: "unknown" } })).toBeNull();
  });
});

describe("merging two searches", () => {
  test("a person in both lists beats a person at the top of one", () => {
    const merged = fuseRankings([["a", "b"], ["c", "b"]]);
    expect(merged.map(({ id }) => id)).toEqual(["b", "a", "c"]);
    expect(merged[0].score).toBeCloseTo(2 / 62);
  });

  test("it keeps only the best ones", () => {
    expect(fuseRankings([["a", "b", "c"]], 2)).toHaveLength(2);
  });
});

const REQUIREMENTS = [
  { id: "r1", label: "Strong React", canonical: "react", kind: "must", weight: 3 },
  { id: "r2", label: "Kubernetes", canonical: "kubernetes", kind: "must", weight: 1 },
  { id: "r3", label: "Jest", canonical: "jest", kind: "nice", weight: 2 },
];

describe("requirements", () => {
  const candidate = {
    resume: { rawText: "Shipped an admin portal in Vue\nAdded Jest tests" },
    profile: {
      skills: [
        { canonical: "vue", quote: "Shipped an admin portal in Vue" },
        { canonical: "jest", quote: "Won a prize for Jest" },
      ],
    },
  };
  const evidence = matchRequirements(REQUIREMENTS, candidate);

  test("the same skill is met, a close one is adjacent, and the rest has no evidence", () => {
    expect(evidence.map(({ verdict }) => verdict)).toEqual(["adjacent", "not_evidenced", "met"]);
  });

  test("a quote that is not in the resume is not verified", () => {
    expect(evidence.map(({ verified }) => verified)).toEqual([true, false, false]);
  });

  test("the score follows the weights", () => {
    expect(requirementScore("must", REQUIREMENTS, evidence)).toBeCloseTo((3 * 0.6 + 1 * 0) / 4);
    expect(requirementScore("nice", REQUIREMENTS, evidence)).toBe(1);
    expect(requirementScore("nice", [], [])).toBe(1);
  });
});

describe("experience", () => {
  test("adds the time since the resume", () => {
    expect(estimateYearsNow(3, new Date("2024-12-27"), NOW)).toBe(5);
    expect(estimateYearsNow(undefined, NOW, NOW)).toBeNull();
  });

  test.each([
    [4, 1], [8, 1], [3, 0.8], [2.5, 0.7], [0, 0.2], // too little: minus 0.2 a year
    [10, 0.8], [30, 0.5], // too much: minus 0.1 a year, never below 0.5
    [null, 0.5],
  ])("%s years for a role that asks for 4 to 8 gives %s", (years, score) => {
    expect(experienceScore(years, { minYears: 4, maxYears: 8 })).toBeCloseTo(score);
  });

  test("never goes below 0, and no range means no problem", () => {
    expect(experienceScore(1, { minYears: 10 })).toBe(0);
    expect(experienceScore(null, {})).toBe(1);
  });
});

describe("similar meaning", () => {
  test("the same direction is 1, and nothing in common is 0", () => {
    expect(cosineSimilarity([0.6, 0.8], [0.6, 0.8])).toBeCloseTo(1);
    expect(cosineSimilarity([1, 0], [0, 1])).toBe(0);
  });

  test("the score stretches the useful part from 0 to 1", () => {
    expect(semanticScore(0.6, 0.5, 0.7)).toBeCloseTo(0.5);
    expect(semanticScore(0.4, 0.5, 0.7)).toBe(0);
    expect(semanticScore(0.9, 0.5, 0.7)).toBe(1);
    expect(semanticScore(null)).toBe(0.5);
  });
});

describe("past applications", () => {
  test("combines the stage and the rating", () => {
    expect(pastScore({ stageReached: "final", rating: 4.2 })).toBeCloseTo(0.825);
  });

  test("says nothing about people we never interviewed", () => {
    expect(pastScore({ stageReached: "screen", rating: null })).toBeNull();
    expect(pastScore(null)).toBeNull();
  });

  test("the most recent application counts", () => {
    const [older, newer] = [{ appliedAt: daysAgo(900) }, { appliedAt: daysAgo(200) }];
    expect(latestApplication([older, newer])).toBe(newer);
    expect(latestApplication([])).toBeNull();
  });
});

describe("does the old reason still matter?", () => {
  const ROLE = {
    requirements: REQUIREMENTS, minYears: 4, location: "Pune or Bangalore", workMode: "hybrid", compMax: 3_000_000, currency: "INR",
  };
  const check = (blocker, { role, candidate, yearsNow = 5 } = {}) =>
    checkBlocker({
      application: { appliedAt: daysAgo(400), closedAt: daysAgo(380), blocker: { source: "human", confirmed: true, ...blocker } },
      candidate: { location: "Bengaluru", resume: { uploadedAt: daysAgo(400) }, profile: { skills: [] }, ...candidate },
      role: { ...ROLE, ...role },
      yearsNow,
    }).status;

  test.each([
    ["runner_up", "resolved"], ["role_closed", "resolved"], ["no_response", "resolved"],
    ["notice_period", "uncertain"], ["candidate_withdrew", "uncertain"], ["unknown", "uncertain"],
    ["performance", "still_applies"],
  ])("%s is always %s", (type, status) => {
    expect(check({ type })).toBe(status);
  });

  test("a missing skill matters only when the role requires it", () => {
    expect(check({ type: "skill_gap", skill: "kafka" })).toBe("resolved");
    expect(check({ type: "skill_gap", skill: "jest" })).toBe("resolved"); // only nice to have
    expect(check({ type: "skill_gap", skill: "K8s" })).toBe("still_applies");
    expect(check({ type: "skill_gap" })).toBe("uncertain");
  });

  test("a newer resume can show the skill, an old one cannot", () => {
    const profile = { skills: [{ canonical: "kubernetes" }] };
    const blocker = { type: "skill_gap", skill: "kubernetes" };
    expect(check(blocker, { candidate: { profile, resume: { uploadedAt: daysAgo(10) } } })).toBe("resolved");
    expect(check(blocker, { candidate: { profile } })).toBe("still_applies");
  });

  test("experience grows with time", () => {
    expect(check({ type: "experience_gap" }, { yearsNow: 4 })).toBe("resolved");
    expect(check({ type: "experience_gap" }, { yearsNow: 3.9 })).toBe("still_applies");
    expect(check({ type: "experience_gap" }, { yearsNow: null })).toBe("uncertain");
  });

  test("pay is compared when we know both numbers", () => {
    const detail = "Expected 25 LPA and the budget was 20 LPA.";
    expect(check({ type: "compensation", detail })).toBe("resolved");
    expect(check({ type: "compensation", detail }, { role: { compMax: 2_500_000 } })).toBe("uncertain");
    expect(check({ type: "compensation", detail }, { role: { compMax: undefined } })).toBe("uncertain");
    expect(check({ type: "compensation", detail }, { role: { currency: "USD" } })).toBe("uncertain");
    expect(check({ type: "compensation", detail: "Too expensive" })).toBe("uncertain");
  });

  test("location is fine when the role is remote or in their city", () => {
    expect(check({ type: "location" })).toBe("resolved"); // Bangalore is Bengaluru
    expect(check({ type: "location" }, { candidate: { location: "Kochi" } })).toBe("still_applies");
    expect(check({ type: "location" }, { candidate: { location: "Kochi" }, role: { workMode: "remote" } })).toBe("resolved");
    expect(check({ type: "location" }, { role: { location: undefined } })).toBe("uncertain");
  });

  test("an AI guess that nobody confirmed is never better than uncertain", () => {
    const guess = { source: "ai", confirmed: false };
    expect(check({ type: "runner_up", ...guess })).toBe("uncertain");
    expect(check({ type: "performance", ...guess })).toBe("still_applies");
    expect(check({ type: "runner_up", source: "ai", confirmed: true })).toBe("resolved");
  });

  test("no application blocks nothing, and no written reason is uncertain", () => {
    expect(checkBlocker({ application: null }).status).toBe("resolved");
    expect(checkBlocker({ application: { blocker: null } }).status).toBe("uncertain");
  });
});

describe("confidence", () => {
  const good = {
    candidate: { profileStatus: "reviewed" },
    application: { rating: 4, notes: "" },
    resumeDate: daysAgo(100),
    requirements: REQUIREMENTS,
    evidence: [{ requirementId: "r1", quote: "React", verified: true }], // 1 of 2 must-haves
    now: NOW,
  };
  const level = (changes) => rateConfidence({ ...good, ...changes }).confidence;

  test("goes down one level for each problem", () => {
    expect(level({})).toBe("high");
    expect(level({ resumeDate: new Date("2024-12-26") })).toBe("medium");
    expect(level({ candidate: { profileStatus: "extracted" } })).toBe("medium");
    expect(level({ application: { rating: null, notes: " " } })).toBe("medium");
    expect(level({ evidence: [{ requirementId: "r1", quote: "React", verified: false }] })).toBe("medium");
    expect(level({ application: null, evidence: [] })).toBe("low");
    expect(level({ application: null, evidence: [], resumeDate: null })).toBe("low");
  });
});

test("the first look trusts work more than a list of skills", () => {
  const requirements = [{ id: "1", label: "React", canonical: "react", kind: "must", weight: 1 }];
  const verdict = (highlights) =>
    takeFirstLook(requirements, {
      profile: { skills: [{ name: "React", canonical: "react", quote: "React" }], experience: [{ title: "Developer", highlights }] },
    })[0].verdict;
  expect(verdict(["Built a shop in React"])).toBe("met");
  expect(verdict(["Helped the team"])).toBe("adjacent");
});

describe("final score", () => {
  const SCORES = { must: 0.9, nice: 0.5, exp: 1, sem: 0.7, past: 0.825 };

  test("adds up skills, experience and similar work", () => {
    // (0.4 * 0.9 + 0.1 * 0.5 + 0.15 * 1 + 0.1 * 0.7) / 0.75 = 0.84
    expect(calculateFit(SCORES)).toBe(84);
  });

  test("history never changes it", () => {
    for (const past of [0, 0.5, 1, null]) expect(calculateFit({ ...SCORES, past })).toBe(84);
  });

  test("roles from before, with a weight for history, get the same score", () => {
    expect(calculateFit(SCORES, { must: 0.4, nice: 0.1, exp: 0.15, sem: 0.1, past: 0.25 })).toBe(84);
    expect(calculateFit(SCORES, { must: 0, nice: 0, exp: 0, sem: 0, past: 1 })).toBe(84);
  });

  test("weak on the must-haves means 59 at most", () => {
    const weak = { must: 0.4, nice: 1, exp: 1, sem: 1 };
    expect(calculateFit(weak)).toBe(59);
    expect(calculateFit({ ...weak, must: 0.5 })).toBe(73);
  });

  test("a part that we do not know is left out", () => {
    expect(calculateFit({ must: 1, nice: 1, exp: null, sem: 1 })).toBe(100);
  });
});

test("the first score, with history, still gives the numbers of the evaluation", () => {
  const scores = { must: 0.9, nice: 0.5, exp: 1, sem: 0.7, past: 0.825 };
  expect(["resolved", "uncertain", "still_applies"].map((status) => calculateFirstFit(scores, status))).toEqual([84, 75, 50]);
  expect(calculateFirstFit({ ...scores, past: 0 }, "resolved")).toBe(63);
});

describe("the whole engine on the seed candidates", () => {
  const ROLE = {
    minYears: 3,
    maxYears: 12,
    location: "Pune",
    workMode: "remote",
    requirements: [
      { id: "1", label: "React", canonical: "react", kind: "must", weight: 3 },
      { id: "2", label: "TypeScript", canonical: "typescript", kind: "must", weight: 2 },
      { id: "3", label: "Next.js", canonical: "next.js", kind: "nice", weight: 1 },
    ],
  };
  const people = buildCandidates().filter(({ candidate }) => candidate.tags.includes("frontend"));
  const scoreAll = () =>
    people.map(({ group, candidate, applications }) => ({
      group,
      ...scoreCandidate({ candidate, applications, role: ROLE, sem: 0.5, now: REFERENCE_DATE }),
    }));

  test("people who nearly got hired rank above resumes stuffed with keywords", () => {
    const fits = (group) => scoreAll().filter((person) => person.group === group).map(({ fit }) => fit);
    const average = (numbers) => numbers.reduce((a, b) => a + b, 0) / numbers.length;
    expect(average(fits("silver_medalist"))).toBeGreaterThan(Math.max(...fits("keyword_stuffed")));
  });

  test("the same input gives the same result", () => {
    expect(scoreAll()).toEqual(scoreAll());
  });

  test("nobody from a blocked group gets through", () => {
    const allowed = people.filter(
      ({ candidate, applications }) => !findExclusion({ candidate, applications, now: REFERENCE_DATE }),
    );
    expect(new Set(allowed.map(({ group }) => group))).toEqual(
      new Set(["regular", "silver_medalist", "keyword_stuffed"]),
    );
  });
});

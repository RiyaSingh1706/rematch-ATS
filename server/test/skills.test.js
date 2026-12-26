import { expect, test } from "vitest";
import { canonicalSkill, skillFamily } from "../src/matching/skills.js";
import { FAMILIES } from "../src/seed/seedData.js";

test.each([
  ["ReactJS", "react"],
  ["  React 18 ", "react"],
  ["Vue 3", "vue"],
  ["Postgres", "postgresql"],
  ["PostgreSQL v16.2", "postgresql"],
  ["K8s", "kubernetes"],
  ["HTML and CSS", "css"],
  ["Node  JS", "node.js"],
])("%s is %s", (name, canonical) => {
  expect(canonicalSkill(name)).toBe(canonical);
});

test("a skill we do not know keeps its own name", () => {
  expect(canonicalSkill("Underwater Welding")).toBe("underwater welding");
  expect(skillFamily("underwater welding")).toBeNull();
});

test("close skills share a family, and different ones do not", () => {
  expect(skillFamily("react")).toBe(skillFamily("vue"));
  expect(skillFamily("aws")).toBe(skillFamily("azure"));
  expect(skillFamily("java")).not.toBe(skillFamily("javascript"));
});

test("every skill in the seed data has a family and keeps its name", () => {
  for (const [name, canonical] of Object.values(FAMILIES).flatMap((family) => family.skills)) {
    expect(canonicalSkill(name)).toBe(canonical);
    expect(skillFamily(canonical), name).not.toBeNull();
  }
});

test("no spelling belongs to two skills", async () => {
  const { default: families } = await import("../src/matching/skills.json", { with: { type: "json" } });
  const names = Object.values(families).flatMap((skills) =>
    Object.entries(skills).flatMap(([canonical, aliases]) => [canonical, ...aliases]),
  );
  expect(names.filter((name, i) => names.indexOf(name) !== i)).toEqual([]);
});

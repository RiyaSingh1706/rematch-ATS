import { expect, test } from "vitest";
import { waitBeforeRetry, willRetry } from "../src/jobs/retries.js";
import { rankPeople } from "../src/matching/rankPeople.js";
import { AppError } from "../src/middleware/errors.js";

test("people whose proof was checked come first, then the best score", () => {
  const ranked = rankPeople([
    { candidateId: "d", fit: 95, readByAi: false },
    { candidateId: "c", fit: 70, readByAi: true },
    { candidateId: "b", fit: 80, readByAi: true },
    { candidateId: "a", fit: 80, readByAi: true },
  ]);
  expect(ranked.map(({ candidateId, rank }) => [candidateId, rank])).toEqual([["a", 1], ["b", 2], ["c", 3], ["d", 4]]);
});

test("a busy AI is tried again, but not forever", () => {
  const busy = Object.assign(new AppError(429, "AI_BUSY", "Busy"), { canRetry: true });
  expect(willRetry(busy, 1)).toBe(true);
  expect(willRetry(busy, 5)).toBe(false);
  expect(waitBeforeRetry("AI_BUSY", 1)).toBe(60_000);
  expect(waitBeforeRetry("AI_FAILED", 2)).toBe(30_000);
});

test("our own errors are final, and surprises are tried again", () => {
  expect(willRetry(new AppError(409, "NOT_OPEN", "Closed"), 1)).toBe(false);
  expect(willRetry(new Error("connection lost"), 1)).toBe(true);
});

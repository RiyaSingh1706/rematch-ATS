import { describe, expect, it } from "vitest";
import { countFunnel } from "../src/services/funnel.js";

const roles = [{ _id: "r1", title: "One", status: "open" }, { _id: "r2", title: "Two", status: "open" }, { _id: "r3", title: "Empty", status: "draft" }];
const match = (roleId, candidateId, decision = "new") => ({ roleId, candidateId, decision });

describe("countFunnel", () => {
  const funnel = countFunnel({
    roles,
    matches: [match("r1", "a", "shortlisted"), match("r1", "b"), match("r1", "c", "dismissed"), match("r2", "a", "shortlisted")],
    firstEmails: [
      { roleId: "r1", candidateId: "a", status: "sent" },
      { roleId: "r1", candidateId: "c", status: "sent" }, // dismissed after we wrote to them
      { roleId: "r2", candidateId: "a", status: "draft" },
    ],
    replies: [{ roleId: "r1", candidateId: "a", reply: { status: "interested" } }],
  });

  it("counts each step for a role", () => {
    expect(funnel.roles[0]).toMatchObject({ surfaced: 3, shortlisted: 2, contacted: 2, replied: 1, interested: 1 });
  });

  it("does not count a draft as contacted", () => {
    expect(funnel.roles[1]).toMatchObject({ surfaced: 1, shortlisted: 1, contacted: 0 });
  });

  it("adds up to the total, and leaves out roles without people", () => {
    expect(funnel.roles).toHaveLength(2);
    expect(funnel.total).toEqual({ surfaced: 4, shortlisted: 3, contacted: 2, replied: 1, interested: 1 });
  });
});

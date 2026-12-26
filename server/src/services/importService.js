import mongoose from "mongoose";
import { canonicalSkill } from "../matching/skills.js";
import { Application } from "../models/Application.js";
import { BackgroundJob } from "../models/BackgroundJob.js";
import { Candidate } from "../models/Candidate.js";
import { buildSearchText } from "./candidateText.js";
import { readCsv } from "./csvRows.js";

// "React; ReactJS" is one skill written twice, so only the first is kept.
function toSkills(names) {
  const skills = new Map();
  for (const name of names) {
    const canonical = canonicalSkill(name);
    if (!skills.has(canonical)) skills.set(canonical, { name, canonical });
  }
  return [...skills.values()];
}

function toCandidate(row) {
  const profile = {
    skills: toSkills(row.skills),
    experience: [],
    totalYears: row.total_years,
  };
  return {
    _id: new mongoose.Types.ObjectId(),
    name: row.name,
    email: row.email,
    phone: row.phone,
    location: row.location,
    currentTitle: row.current_title,
    profile,
    // Skills typed in by a person count as reviewed. Without any, the resume still has to be read.
    profileStatus: row.skills.length ? "reviewed" : "pending",
    searchText: buildSearchText({ currentTitle: row.current_title, profile }),
    consent: { status: row.consent ?? "unknown" },
    tags: row.tags,
  };
}

function toApplication(row, candidateId) {
  return {
    candidateId,
    jobTitle: row.job_title,
    appliedAt: row.applied_at,
    closedAt: row.closed_at,
    stageReached: row.stage,
    outcome: row.outcome,
    rating: row.rating ?? null,
    notes: row.notes ?? "",
    blocker: row.blocker
      ? {
          type: row.blocker,
          detail: row.blocker_detail ?? "",
          skill: row.blocker_skill && canonicalSkill(row.blocker_skill),
          source: "human",
          confirmed: true,
        }
      : null,
  };
}

// Gives each row a status: ready, duplicate (we already have this email) or error.
async function checkRows(rows) {
  const emails = rows.map((row) => row.candidate?.email).filter(Boolean);
  const existing = await Candidate.find({ email: { $in: emails } }, "email").lean();
  const idByEmail = new Map(existing.map((candidate) => [candidate.email, String(candidate._id)]));
  const firstRowByEmail = new Map();

  return rows.map((row) => {
    const email = row.candidate?.email;
    if (idByEmail.has(email)) {
      return {
        ...row,
        status: "duplicate",
        problems: ["This email is already in your candidates, so nothing was changed for them"],
        candidateId: idByEmail.get(email),
      };
    }
    if (row.problems.length) return { ...row, status: "error" };
    if (firstRowByEmail.has(email)) {
      return {
        ...row,
        status: "duplicate",
        problems: [`This email is also in row ${firstRowByEmail.get(email)}, which is the one we use`],
      };
    }
    firstRowByEmail.set(email, row.row);
    return { ...row, status: "ready" };
  });
}

async function saveRows(rows) {
  const candidates = rows.map((row) => toCandidate(row.candidate));
  const applications = rows.flatMap((row, index) =>
    row.application ? [toApplication(row.application, candidates[index]._id)] : [],
  );
  // Either everything is saved or nothing is, so a failure never leaves half an import behind.
  await mongoose.connection.transaction(async (session) => {
    await Candidate.insertMany(candidates, { session });
    const saved = await Application.insertMany(applications, { session });
    // Notes without a reason: the AI reads them later and suggests one.
    const unexplained = saved.filter(
      ({ notes, blocker, outcome }) => notes && !blocker && !["hired", "active"].includes(outcome),
    );
    await BackgroundJob.insertMany(
      unexplained.map(({ _id }) => ({ type: "suggest_blocker", payload: { applicationId: _id } })),
      { session },
    );
  });
}

// Preview and commit run the same checks. Only commit saves, and only the rows that are ready.
export async function importCandidates({ csv, commit }) {
  const { rows, ignoredColumns } = readCsv(csv);
  const checked = await checkRows(rows);
  const ready = checked.filter((row) => row.status === "ready");
  const count = (status) => checked.filter((row) => row.status === status).length;

  if (commit && ready.length) await saveRows(ready);

  return {
    imported: commit ? ready.length : 0,
    counts: { ready: ready.length, duplicate: count("duplicate"), error: count("error") },
    ignoredColumns,
    rows: checked.map(({ row, status, problems, candidateId, cells }) => ({
      row,
      status,
      problems,
      candidateId,
      name: cells.name,
      email: cells.email,
      jobTitle: cells.job_title,
    })),
  };
}

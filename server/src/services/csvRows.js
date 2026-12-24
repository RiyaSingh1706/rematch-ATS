import { parse } from "csv-parse/sync";
import { z } from "zod";
import { AppError } from "../middleware/errors.js";
import { BLOCKER_TYPES, CONSENT_STATUSES, OUTCOMES, STAGES } from "../models/constants.js";

const MAX_ROWS = 2000;

const CANDIDATE_COLUMNS = [
  "name", "email", "phone", "location", "current_title", "total_years", "skills", "tags", "consent",
];
const APPLICATION_COLUMNS = [
  "job_title", "applied_at", "closed_at", "stage", "outcome", "rating", "notes",
  "blocker", "blocker_detail", "blocker_skill",
];
const COLUMNS = [...CANDIDATE_COLUMNS, ...APPLICATION_COLUMNS];

// "Current Title", "current title" and "current_title" are all the same column or value.
const toCode = (value) => value.trim().toLowerCase().replace(/[\s-]+/g, "_");

/* ---------- Reading one cell ---------- */

const optional = (schema) => z.preprocess((value) => (value === "" ? undefined : value), schema.optional());
const requiredText = (max) => z.string().min(1, "is missing").max(max, `is longer than ${max} characters`);
const text = (max) => optional(z.string().max(max, `is longer than ${max} characters`));

const oneOf = (values) =>
  z.string().transform(toCode).pipe(z.enum(values, { error: `must be one of: ${values.join(", ")}` }));

const number = (min, max) =>
  z.coerce
    .number({ error: "must be a number" })
    .min(min, `must be between ${min} and ${max}`)
    .max(max, `must be between ${min} and ${max}`);

// Accepts 2025-03-28, and 28/03/2025 or 28-03-2025, which is how Excel saves dates in India.
const date = z.string().transform((value, context) => {
  const iso = value.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const dayFirst = value.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  const [year, month, day] = iso ? iso.slice(1).map(Number) : (dayFirst?.slice(1).map(Number).reverse() ?? []);
  const result = new Date(Date.UTC(year, month - 1, day));

  // Date.UTC turns 31 February into 3 March, so check that the day did not move.
  if (Number.isNaN(result.getTime()) || result.getUTCMonth() !== month - 1 || result.getUTCDate() !== day) {
    context.addIssue({ code: "custom", message: "must be a date like 2025-03-28 or 28/03/2025" });
    return z.NEVER;
  }
  if (result > new Date()) {
    context.addIssue({ code: "custom", message: "is in the future" });
    return z.NEVER;
  }
  return result;
});

const list = z.string().transform((value) => [
  ...new Map(
    value
      .split(";")
      .map((item) => item.trim())
      .filter(Boolean)
      .map((item) => [item.toLowerCase(), item]),
  ).values(),
]);

/* ---------- Reading one row ---------- */

const candidateSchema = z.object({
  name: requiredText(120),
  email: requiredText(200).toLowerCase().pipe(z.email("is not a valid email address")),
  phone: text(40),
  location: text(120),
  current_title: text(120),
  total_years: optional(number(0, 60)),
  skills: list,
  tags: list,
  consent: optional(oneOf(CONSENT_STATUSES)),
});

const applicationSchema = z
  .object({
    job_title: requiredText(120),
    applied_at: requiredText(20).pipe(date),
    closed_at: optional(date),
    stage: requiredText(40).pipe(oneOf(STAGES)),
    outcome: requiredText(40).pipe(oneOf(OUTCOMES)),
    rating: optional(number(1, 5)),
    notes: text(5000),
    blocker: optional(oneOf(BLOCKER_TYPES)),
    blocker_detail: text(500),
    blocker_skill: text(80),
  })
  .superRefine((row, context) => {
    const problem = (path, message) => context.addIssue({ code: "custom", path: [path], message });
    if (row.closed_at && row.closed_at < row.applied_at) problem("closed_at", "is before applied_at");
    if (row.blocker === "skill_gap" && !row.blocker_skill) {
      problem("blocker_skill", "is needed when blocker is skill_gap");
    }
    if (!row.blocker && (row.blocker_detail || row.blocker_skill)) {
      problem("blocker", "is missing, but blocker_detail or blocker_skill is filled in");
    }
  });

const describe = (issue) => `${issue.path.join(".")} ${issue.message}`;

function readRow(cells) {
  const candidate = candidateSchema.safeParse(cells);
  // The application part is optional, but once one of its cells is filled in it has to be complete.
  const hasApplication = APPLICATION_COLUMNS.some((column) => cells[column] !== "");
  const application = hasApplication ? applicationSchema.safeParse(cells) : null;

  return {
    candidate: candidate.data,
    application: application?.data ?? null,
    problems: [...(candidate.error?.issues ?? []), ...(application?.error?.issues ?? [])].map(describe),
  };
}

/* ---------- Reading the file ---------- */

function parseCsv(csv) {
  try {
    return parse(csv, { bom: true, trim: true, relax_column_count: true });
  } catch (error) {
    throw new AppError(400, "CSV_INVALID", `The file could not be read: ${error.message}.`);
  }
}

// Returns every filled row with its number in the spreadsheet, its data and its problems.
export function readCsv(csv) {
  const [header = [], ...records] = parseCsv(csv);
  const columns = header.map(toCode);

  const missing = ["name", "email"].filter((column) => !columns.includes(column));
  if (missing.length) {
    throw new AppError(
      400,
      "CSV_COLUMNS_MISSING",
      `The first row must have the column names. Missing: ${missing.join(", ")}.`,
    );
  }
  const repeated = COLUMNS.find((column) => columns.indexOf(column) !== columns.lastIndexOf(column));
  if (repeated) {
    throw new AppError(400, "CSV_COLUMN_REPEATED", `The column ${repeated} is in the file twice.`);
  }

  const rows = records
    .map((values, index) => ({ values, row: index + 2 })) // row 1 is the header
    .filter(({ values }) => values.some((value) => value !== ""));

  if (rows.length === 0) throw new AppError(400, "CSV_EMPTY", "The file has column names but no people in it.");
  if (rows.length > MAX_ROWS) {
    throw new AppError(400, "CSV_TOO_LONG", `Import at most ${MAX_ROWS} people at a time. This file has ${rows.length}.`);
  }

  return {
    ignoredColumns: header.filter((name, index) => name && !COLUMNS.includes(columns[index])),
    rows: rows.map(({ values, row }) => {
      const cells = Object.fromEntries(COLUMNS.map((column) => [column, values[columns.indexOf(column)] ?? ""]));
      const result = { row, cells, ...readRow(cells) };
      if (values.length > header.length) {
        result.problems.unshift('has too many columns. Put text that contains a comma inside "quotes"');
      }
      return result;
    }),
  };
}

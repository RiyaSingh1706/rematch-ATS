import { createHash } from "node:crypto";
import { buildSearchText, hashText } from "../services/candidateText.js";
import { createRandom } from "./random.js";
import { CITIES, COLLEGES, COMPANIES, FAMILIES, FIRST_NAMES, LAST_NAMES } from "./seedData.js";

const RANDOM_SEED = 20261223;

// All dates count back from this day, so every run gives identical data.
// "Recently contacted" people stop being recent about 60 days after it.
export const REFERENCE_DATE = new Date("2026-12-23T00:00:00Z");

const DAY = 24 * 60 * 60 * 1000;
const YEAR = 365.25 * DAY;

// 50 people in each of the 6 job families = 300.
const GROUPS_PER_FAMILY = {
  regular: 29,
  silver_medalist: 7,
  keyword_stuffed: 3,
  opted_out: 2,
  consent_expired: 2,
  recently_contacted: 2,
  currently_active: 2,
  consent_withdrawn: 1,
  conduct_flag: 1,
  already_hired: 1,
};

// 5 people in each family = 30 kept aside for the evaluation in module 9.
const RESERVED_PER_FAMILY = { regular: 3, silver_medalist: 1, keyword_stuffed: 1 };

const REGULAR_BLOCKERS = [
  "runner_up", "role_closed", "no_response", "skill_gap", "experience_gap", "compensation",
  "location", "notice_period", "candidate_withdrew", "performance", "unknown",
];

export const daysBefore = (date, days) => new Date(date.getTime() - days * DAY);
export const monthYear = (date) =>
  date.toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });
export const makeId = (key) => createHash("sha256").update(key).digest("hex").slice(0, 24);

export function levelFor(years) {
  if (years < 2.5) return 0;
  if (years < 5) return 1;
  if (years < 9) return 2;
  return 3;
}

function toSkill([name, canonical]) {
  return { name, canonical };
}

/* ---------- Application history ---------- */

// Each function returns how an application ended for that reason.
const ENDINGS = {
  runner_up: (r, p) => ({
    outcome: "rejected",
    stageReached: "final",
    rating: r.decimal(3.9, 4.9),
    detail: "Close second in the final round. The role was filled by another candidate.",
    notes: `Very strong final round. Clear and specific about ${p.strength}. The panel was split and would gladly interview them again.`,
  }),
  role_closed: (r, p) => ({
    outcome: "stalled",
    stageReached: r.pick(["screen", "interview", "final"]),
    rating: r.decimal(3.2, 4.6),
    detail: r.pick(["Hiring was frozen before a decision was made.", "The role was cancelled after a budget change."]),
    notes: `Good conversation, solid on ${p.strength}. The process stopped on our side, not because of the candidate.`,
  }),
  no_response: (r) => ({
    outcome: "stalled",
    stageReached: r.pick(["applied", "screen"]),
    rating: null,
    detail: "We did not reply in time and the application went cold.",
    notes: "",
  }),
  skill_gap: (r, p) => ({
    outcome: "rejected",
    stageReached: r.pick(["screen", "interview"]),
    rating: r.decimal(2.6, 3.7),
    detail: `The role needed hands-on ${p.missing.name}, which the candidate did not have.`,
    skill: p.missing.canonical,
    notes: `Good on ${p.strength}, but no real experience with ${p.missing.name}. Worth another look for a role that does not need it.`,
  }),
  experience_gap: (r, p) => ({
    outcome: "rejected",
    stageReached: r.pick(["screen", "interview"]),
    rating: r.decimal(3, 4),
    detail: `The role asked for ${Math.ceil(p.years) + r.int(2, 3)}+ years and the candidate had ${p.years}.`,
    notes: `Promising and learns fast. Good instincts on ${p.strength}, but too early for the level we needed.`,
  }),
  compensation: (r, p) => {
    const budget = Math.round(8 + p.years * 3.2);
    const outcome = r.pick(["offer_declined", "withdrawn"]);
    return {
      outcome,
      stageReached: outcome === "offer_declined" ? "offer" : "final",
      rating: r.decimal(3.8, 4.8),
      detail: `Expected ${budget + r.int(3, 8)} LPA and the budget was ${budget} LPA.`,
      notes: `Strong on ${p.strength}. We could not agree on pay. Everything else was positive.`,
    };
  },
  location: (r, p) => ({
    outcome: r.pick(["withdrawn", "rejected"]),
    stageReached: r.pick(["screen", "interview"]),
    rating: r.decimal(3.2, 4.4),
    detail: `The role was onsite in ${p.otherCity} and the candidate wanted to stay in ${p.city}.`,
    notes: `Liked their work on ${p.strength}. Not able to relocate for family reasons.`,
  }),
  notice_period: (r, p) => ({
    outcome: "rejected",
    stageReached: r.pick(["interview", "final"]),
    rating: r.decimal(3.3, 4.5),
    detail: "The candidate had a 90 day notice period and we needed someone within 30 days.",
    notes: `Good interview, strong on ${p.strength}. Timing was the only real problem.`,
  }),
  candidate_withdrew: (r, p) => ({
    outcome: "withdrawn",
    stageReached: r.pick(["screen", "interview", "final"]),
    rating: r.decimal(3.4, 4.6),
    detail: r.pick(["Accepted another offer during our process.", "Decided to stay with their current employer."]),
    notes: `We wanted to move forward. Good depth on ${p.strength}.`,
  }),
  performance: (r, p) => ({
    outcome: "rejected",
    stageReached: r.pick(["interview", "final"]),
    rating: r.decimal(1.4, 2.6),
    detail: "Did not meet the bar in the practical interview.",
    notes: `Struggled to explain their own decisions on ${p.strength}. Needed a lot of prompting in the practical task.`,
  }),
  unknown: (r) => ({
    outcome: "rejected",
    stageReached: r.pick(["applied", "screen"]),
    rating: null,
    detail: "No reason was recorded.",
    notes: "",
  }),
  conduct: (r) => ({
    outcome: "rejected",
    stageReached: r.pick(["interview", "final"]),
    rating: r.decimal(1, 2),
    detail: "Conduct concern recorded by the hiring team. Do not consider again.",
    notes: "Behaviour towards the interview panel was not acceptable. Raised with HR.",
  }),
};

function endedApplication(r, type, person, jobTitle, appliedAt) {
  const { detail, skill, ...ending } = ENDINGS[type](r, person);
  const checkedByHuman = type === "conduct" || r.chance(0.65);
  return {
    jobTitle,
    appliedAt,
    closedAt: new Date(appliedAt.getTime() + r.int(10, 60) * DAY),
    ...ending,
    blocker: {
      type,
      detail,
      ...(skill && { skill }),
      source: checkedByHuman ? "human" : "ai",
      confirmed: checkedByHuman,
    },
  };
}

function latestApplication(r, group, blockerType, person, jobTitle, appliedAt) {
  if (group === "currently_active") {
    return {
      jobTitle,
      appliedAt,
      stageReached: r.pick(["applied", "screen", "interview"]),
      outcome: "active",
      rating: null,
      notes: "",
      blocker: null,
    };
  }
  if (group === "already_hired") {
    return {
      jobTitle,
      appliedAt,
      closedAt: new Date(appliedAt.getTime() + r.int(25, 60) * DAY),
      stageReached: "offer",
      outcome: "hired",
      rating: r.decimal(4, 4.9),
      notes: `Excellent throughout, especially on ${person.strength}. Offer accepted.`,
      blocker: null,
    };
  }
  return endedApplication(r, blockerType, person, jobTitle, appliedAt);
}

/* ---------- Profile and resume ---------- */

export function buildExperience(r, family, years, resumeDate, highlights) {
  const jobCount = Math.min(years < 2 ? 1 : years < 5 ? 2 : r.int(3, 4), highlights.length);
  const companies = r.sample(COMPANIES, jobCount);
  const jobLength = years / jobCount;

  // Newest job first. Each job's title fits the experience the person had by then.
  return companies.map((company, i) => {
    const yearsAtEnd = years - i * jobLength;
    return {
      title: family.titles[levelFor(i === 0 ? years : yearsAtEnd - jobLength / 2)],
      company,
      start: new Date(resumeDate.getTime() - (i + 1) * jobLength * YEAR),
      ...(i > 0 && { end: new Date(resumeDate.getTime() - i * jobLength * YEAR) }),
      highlights: highlights.filter((_, h) => h % jobCount === i),
    };
  });
}

export function buildResumeText(person, profile) {
  const jobs = profile.experience.flatMap((job) => [
    `${job.title}, ${job.company} (${monthYear(job.start)} - ${job.end ? monthYear(job.end) : "Present"})`,
    ...job.highlights.map((line) => `- ${line}`),
    "",
  ]);
  return [
    person.name,
    `${person.currentTitle} | ${person.location}`,
    `${person.email} | ${person.phone}`,
    "",
    "SUMMARY",
    profile.summary,
    "",
    "EXPERIENCE",
    ...jobs,
    "SKILLS",
    profile.skills.map((skill) => skill.name).join(", "),
    "",
    "EDUCATION",
    ...profile.education,
  ].join("\n");
}

// Real experience: every skill is backed by a sentence in the resume.
function solidProfile(r, family, currentTitle, years) {
  const chosen = r.sample(family.skills, Math.min(5 + levelFor(years) + r.int(0, 2), 10));
  const skills = chosen.map(([name, canonical, lines]) => ({
    name,
    canonical,
    quote: r.fill(r.pick(lines)),
  }));
  const topSkills = skills.slice(0, 3).map((skill) => skill.name);
  return {
    skills,
    highlights: skills.map((skill) => skill.quote),
    summary: `${currentTitle} with ${years} years of experience in ${r.pick(family.focus)}. Strongest in ${topSkills[0]}, ${topSkills[1]} and ${topSkills[2]}.`,
  };
}

// Lists almost everything as a skill, but the work history does not back it up.
function stuffedProfile(r, family, currentTitle, years) {
  const others = Object.values(FAMILIES).filter((other) => other !== family).flatMap((other) => other.skills);
  const byCanonical = new Map([...family.skills, ...r.sample(others, 14)].map((skill) => [skill[1], skill]));
  const listed = r.shuffle([...byCanonical.values()]).map(toSkill);
  const skillsLine = listed.map((skill) => skill.name).join(", ");
  return {
    skills: listed.map((skill) => ({ ...skill, quote: skillsLine })),
    highlights: r.sample(
      [
        "Worked on various projects using many modern tools",
        "Helped the team with daily tasks and meetings",
        "Took part in training sessions and online courses",
        "Responsible for different activities as required",
        "Supported senior colleagues with ongoing work",
      ],
      3,
    ),
    summary: `Expert ${currentTitle} with ${years} years of experience and mastery of ${listed.slice(0, 6).map((s) => s.name).join(", ")} and many more.`,
  };
}

/* ---------- One person ---------- */

function buildPerson(r, { familyKey, group, blockerType, reserved, name, number }) {
  const family = FAMILIES[familyKey];
  const email = `${name.toLowerCase().replace(" ", ".")}.${number}@example.com`;
  const id = makeId(`candidate:${email}`);

  let years;
  if (group === "keyword_stuffed") years = r.decimal(0.6, 1.9);
  else if (blockerType === "experience_gap") years = r.decimal(1, 3);
  else if (group === "silver_medalist") years = r.decimal(3.5, 11);
  else years = r.decimal(1.2, 12);

  const appliedAt = daysBefore(REFERENCE_DATE, group === "currently_active" ? r.int(5, 40) : r.int(90, 900));
  const currentTitle = family.titles[levelFor(years)];
  const city = r.pick(CITIES);
  const base = {
    name,
    email,
    // 555-01xx numbers are reserved for fiction, so these can never reach anyone.
    phone: `+1 ${r.int(201, 989)} 555 01${String(r.int(0, 99)).padStart(2, "0")}`,
    location: city,
    currentTitle,
  };

  const makeProfile = group === "keyword_stuffed" ? stuffedProfile : solidProfile;
  const { skills, highlights, summary } = makeProfile(r, family, currentTitle, years);
  const graduated = new Date(appliedAt.getTime() - years * YEAR).getUTCFullYear();
  const profile = {
    summary,
    skills,
    experience: buildExperience(r, family, years, appliedAt, highlights),
    education: [`${family.degree}, ${r.pick(COLLEGES)}, ${graduated}`],
    totalYears: years,
  };
  const rawText = buildResumeText(base, profile);

  const known = new Set(skills.map((skill) => skill.canonical));
  const missing = family.skills.find(([, canonical]) => !known.has(canonical));
  const person = {
    years,
    city,
    otherCity: r.pick(CITIES.filter((other) => other !== city)),
    strength: skills[0].name,
    missing: missing && toSkill(missing),
  };

  const candidate = {
    _id: id,
    ...base,
    resume: {
      fileName: `${name.toLowerCase().replace(" ", "-")}-resume.pdf`,
      rawText,
      textHash: hashText(rawText),
      uploadedAt: appliedAt,
    },
    profile,
    profileStatus: r.chance(0.75) ? "reviewed" : "extracted",
    searchText: buildSearchText({ currentTitle, profile }),
    doNotContact: group === "opted_out",
    ...(group === "opted_out" && { doNotContactReason: "Asked us not to contact them again." }),
    consent: buildConsent(r, group),
    ...buildLastContact(r, group, appliedAt),
    tags: [familyKey, ...(r.chance(0.15) ? ["referral"] : [])],
    evaluationReserved: reserved,
  };

  const applications = [latestApplication(r, group, blockerType, person, currentTitle, appliedAt)];
  const olderCount = r.pick([0, 0, 0, 1, 1, 2]);
  let olderDate = appliedAt;
  for (let i = 0; i < olderCount; i++) {
    olderDate = daysBefore(olderDate, r.int(150, 330));
    const yearsThen = Math.round((years - (appliedAt - olderDate) / YEAR) * 10) / 10;
    if (yearsThen < 0.5) break;
    const type = r.pick(["no_response", "role_closed", "unknown", yearsThen < 4 ? "experience_gap" : "runner_up"]);
    const title = family.titles[levelFor(yearsThen)];
    applications.push(endedApplication(r, type, { ...person, years: yearsThen }, title, olderDate));
  }

  return {
    group,
    candidate,
    applications: applications.map((application, i) => ({
      _id: makeId(`application:${email}:${i}`),
      candidateId: id,
      ...application,
    })),
  };
}

function buildConsent(r, group) {
  if (group === "consent_withdrawn") return { status: "withdrawn" };
  if (group === "consent_expired") {
    return { status: "granted", expiresAt: daysBefore(REFERENCE_DATE, r.int(10, 300)) };
  }
  if (group === "regular" && r.chance(0.2)) return { status: "unknown" };
  return { status: "granted", expiresAt: daysBefore(REFERENCE_DATE, -r.int(180, 700)) };
}

function buildLastContact(r, group, appliedAt) {
  if (group === "recently_contacted") {
    return { lastContactedAt: daysBefore(REFERENCE_DATE, r.int(3, 30)) };
  }
  // Everyone else was last contacted around their application, outside the 90 day cooldown.
  const contactedAt = new Date(appliedAt.getTime() + r.int(1, 10) * DAY);
  const isOldEnough = REFERENCE_DATE - contactedAt > 95 * DAY;
  return isOldEnough && r.chance(0.5) ? { lastContactedAt: contactedAt } : {};
}

/* ---------- Everyone ---------- */

export function buildCandidates() {
  const r = createRandom(RANDOM_SEED);
  const allNames = FIRST_NAMES.flatMap((first) => LAST_NAMES.map((last) => `${first} ${last}`));
  const names = r.sample(allNames, 300);
  const people = [];
  let blockerTurn = 0;

  for (const familyKey of Object.keys(FAMILIES)) {
    for (const [group, count] of Object.entries(GROUPS_PER_FAMILY)) {
      for (let i = 0; i < count; i++) {
        people.push(
          buildPerson(r, {
            familyKey,
            group,
            blockerType: chooseBlocker(r, group, () => REGULAR_BLOCKERS[blockerTurn++ % REGULAR_BLOCKERS.length]),
            reserved: i < (RESERVED_PER_FAMILY[group] ?? 0),
            name: names[people.length],
            number: people.length + 1,
          }),
        );
      }
    }
  }
  return people;
}

function chooseBlocker(r, group, nextRegular) {
  if (group === "silver_medalist") return "runner_up";
  if (group === "keyword_stuffed") return "performance";
  if (group === "conduct_flag") return "conduct";
  if (group === "currently_active" || group === "already_hired") return null;
  return nextRegular();
}

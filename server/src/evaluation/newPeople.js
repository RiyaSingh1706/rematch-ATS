import { buildSearchText, hashText } from "../services/candidateText.js";
import { buildCandidates, buildExperience, buildResumeText, daysBefore, levelFor, makeId, REFERENCE_DATE } from "../seed/buildCandidates.js";
import { createRandom } from "../seed/random.js";
import { CITIES, COLLEGES, FAMILIES, FIRST_NAMES, LAST_NAMES } from "../seed/seedData.js";
import { EVALUATION_ROLES } from "./roles.js";
import { OTHER_LINES, WORK_LINES } from "./workLines.js";

const RANDOM_SEED = 20270102;
const PLAIN = 0.2; // how often the work is described without the name of the skill

/**
 * The 20 people for each role. "musts" is how many of the must-haves they name, "shown" how often there is work that
 * shows a skill, and "years" is compared with the range of the role. It is a mix, as in a real pool: some fit,
 * many fit partly, and some only say that they do. The grader never sees these kinds.
 */
const KINDS = [
  { count: 5, musts: 4, shown: 0.9, nice: 0.5, years: ({ minYears, maxYears }) => [minYears, maxYears] },
  { count: 4, musts: 3, shown: 0.8, nice: 0.5, years: ({ minYears, maxYears }) => [minYears - 1, maxYears + 2] },
  { count: 5, musts: 2, shown: 0.7, nice: 0.4, years: () => [1.5, 12] },
  { count: 3, musts: 4, shown: 0.15, nice: 0.8, years: () => [1.5, 12] },
  { count: 1, musts: 4, shown: 0.9, nice: 0.5, years: ({ minYears }) => [0.8, minYears - 1] },
  { count: 2, musts: 0, shown: 0.8, nice: 0, years: () => [1.5, 12], isOtherField: true },
];

function buildPerson(r, { role, kind, name, number }) {
  const fields = Object.keys(WORK_LINES);
  const field = kind.isOtherField ? r.pick(fields.filter((key) => key !== role.key)) : role.key;
  const family = FAMILIES[field];
  const asked = new Set(role.requirements.map(({ canonical }) => canonical));
  const pickAsked = (wanted) => role.requirements.filter(({ kind }) => kind === wanted).map(({ canonical }) => canonical);

  const own = [...r.sample(pickAsked("must"), kind.musts), ...pickAsked("nice").filter(() => r.chance(kind.nice))].map((canonical) => {
    const { name: skill, lines, plain } = WORK_LINES[role.key][canonical];
    return { name: skill, canonical, line: r.chance(PLAIN) ? plain : r.pick(lines) };
  });
  const others = r
    .sample(family.skills.filter(([, canonical]) => !asked.has(canonical)), kind.isOtherField ? 6 : r.int(2, 4))
    .map(([skill, canonical, lines]) => ({ name: skill, canonical, line: r.pick(lines) }));

  const all = r.shuffle([...own, ...others]);
  const list = all.map(({ name: skill }) => skill).join(", ");
  const skills = all.map(({ name: skill, canonical, line }) => ({
    name: skill,
    canonical,
    quote: r.chance(kind.shown) ? r.fill(line) : list, // without work, the list is all there is
  }));
  const work = skills.map(({ quote }) => quote).filter((quote) => quote !== list);
  const highlights = [...work, ...r.sample(OTHER_LINES, Math.max(1, 4 - work.length)).map(r.fill)];

  const [from, to] = kind.years(role);
  const years = r.decimal(Math.max(0.8, from), to);
  const appliedAt = daysBefore(REFERENCE_DATE, r.int(20, 330));
  const currentTitle = family.titles[levelFor(years)];
  const email = `${name.toLowerCase().replace(" ", ".")}.r3.${number}@example.com`;
  const person = {
    name,
    email,
    phone: `+1 ${r.int(201, 989)} 555 01${String(r.int(0, 99)).padStart(2, "0")}`, // these numbers belong to nobody
    location: r.pick(CITIES),
    currentTitle,
  };
  const graduated = appliedAt.getUTCFullYear() - Math.ceil(years);
  const profile = {
    summary: `${currentTitle} with ${years} years of experience in ${r.pick(family.focus)}. Strongest in ${all[0].name} and ${all[1].name}.`,
    skills,
    experience: buildExperience(r, family, years, appliedAt, highlights),
    education: [`${family.degree}, ${r.pick(COLLEGES)}, ${graduated}`],
    totalYears: years,
  };
  const rawText = buildResumeText(person, profile);
  return {
    roleKey: role.key,
    applications: [], // old applications are not part of this test
    candidate: {
      _id: makeId(`evaluation:${email}`),
      ...person,
      resume: { rawText, textHash: hashText(rawText), uploadedAt: appliedAt },
      profile,
      profileStatus: "reviewed",
      searchText: buildSearchText({ currentTitle, profile }),
    },
  };
}

/** The 100 people of round 3. They exist only here: not in the pool, and not in the database. */
export function buildNewPeople() {
  const r = createRandom(RANDOM_SEED);
  const taken = new Set(buildCandidates().map(({ candidate }) => candidate.name));
  const names = r.shuffle(FIRST_NAMES.flatMap((first) => LAST_NAMES.map((last) => `${first} ${last}`)).filter((name) => !taken.has(name)));
  return EVALUATION_ROLES.flatMap((role) => KINDS.flatMap((kind) => Array.from({ length: kind.count }, () => ({ role, kind })))).map(
    ({ role, kind }, i) => buildPerson(r, { role, kind, name: names[i], number: i + 1 }),
  );
}

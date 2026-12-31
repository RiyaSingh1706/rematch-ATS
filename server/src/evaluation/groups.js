import { latestApplication } from "../matching/pastSignal.js";
import { STAGES } from "../models/constants.js";

const YEARS = ["Under 3 years", "3 to 6 years", "6 to 9 years", "Over 9 years"];

function yearsGroup(years) {
  if (years < 3) return YEARS[0];
  if (years < 6) return YEARS[1];
  return years < 9 ? YEARS[2] : YEARS[3];
}

// Never gender, religion or caste: we do not store them, and guessing them from a name would be wrong.
const GROUPS = {
  city: ({ candidate }) => candidate.location,
  college: ({ candidate }) => candidate.profile.education[0].split(", ")[1],
  years: ({ candidate }) => yearsGroup(candidate.profile.totalYears),
  stage: ({ applications }) => latestApplication(applications).stageReached,
};
const FIXED_ORDER = { years: YEARS, stage: STAGES };

/**
 * Compares who we looked at with who reached the top 10. "topOrders" has one list for each role.
 * A group with a much larger share of the top 10 is not proof of a problem, but it is worth a look.
 */
export function compareGroups(people, topOrders) {
  const byId = new Map(people.map((person) => [person.candidate._id, person]));
  const top = topOrders.flat().map((id) => byId.get(id));

  return Object.entries(GROUPS).map(([by, getGroup]) => {
    const share = (list, name) => list.filter((person) => getGroup(person) === name).length / list.length;
    const names = [...new Set(people.map(getGroup))].sort();
    return {
      by,
      groups: (FIXED_ORDER[by]?.filter((name) => names.includes(name)) ?? names).map((name) => ({
        name,
        people: people.filter((person) => getGroup(person) === name).length,
        everyone: share(people, name),
        top: share(top, name),
      })),
    };
  });
}

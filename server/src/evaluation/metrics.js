// "order" is a list of ids with the best first, and "grades" is a Map from id to a grade from 0 to 3.

export const RELEVANT_FROM = 2; // grade 2 "good" and 3 "great" are the people we want to find

const gradeOf = (grades, id) => grades.get(id) ?? 0;
export const isRelevant = (grades, id) => gradeOf(grades, id) >= RELEVANT_FROM;
export const countRelevant = (grades) => [...grades.keys()].filter((id) => isRelevant(grades, id)).length;

/** How many of the first k people are relevant, as a share of k. */
export function precisionAt(k, order, grades) {
  return order.slice(0, k).filter((id) => isRelevant(grades, id)).length / k;
}

/** How many of all relevant people are in the first k. Null when nobody is relevant. */
export function recallAt(k, order, grades) {
  const relevant = countRelevant(grades);
  return relevant ? order.slice(0, k).filter((id) => isRelevant(grades, id)).length / relevant : null;
}

// A great person counts much more than a good one, and a high place counts more than a low one.
const gain = (sortedGrades) => sortedGrades.reduce((sum, grade, i) => sum + (2 ** grade - 1) / Math.log2(i + 2), 0);

/** How close the first k are to the best possible order: 1 is perfect. Null when everyone has grade 0. */
export function ndcgAt(k, order, grades) {
  const best = gain([...grades.values()].toSorted((a, b) => b - a).slice(0, k));
  return best ? gain(order.slice(0, k).map((id) => gradeOf(grades, id))) / best : null;
}

/** The people in the first k who should not be there. */
export const falsePositivesAt = (k, order, grades) => order.slice(0, k).filter((id) => !isRelevant(grades, id));

/** The average, without the roles where a number could not be calculated. */
export function average(numbers) {
  const known = numbers.filter((number) => number != null);
  return known.length ? known.reduce((sum, number) => sum + number, 0) / known.length : null;
}

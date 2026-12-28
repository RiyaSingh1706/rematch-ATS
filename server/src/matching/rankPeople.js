const isBefore = (a, b) => (a.candidateId < b.candidateId ? -1 : 1);

/**
 * Puts scored people in order and gives everyone a rank.
 * AI is stricter than comparing skill names, so people it has read come first. Otherwise
 * somebody nobody looked at closely could pass a person whose proof was checked.
 */
export function rankPeople(people) {
  return people
    .toSorted((a, b) => b.readByAi - a.readByAi || b.fit - a.fit || isBefore(a, b))
    .map((person, index) => ({ ...person, rank: index + 1 }));
}

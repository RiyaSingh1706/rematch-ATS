export const FUNNEL_STEPS = ["surfaced", "shortlisted", "contacted", "replied", "interested"];

const pairKey = ({ roleId, candidateId }) => `${roleId} ${candidateId}`;
const keysOf = (list) => new Set(list.map(pairKey));

/**
 * Counts how far people got, for each role and together. One person in two roles counts twice.
 * Somebody we wrote to stays counted as shortlisted, because the shortlist is where they came from.
 */
export function countFunnel({ matches, firstEmails, replies, roles }) {
  const interested = keysOf(replies.filter(({ reply }) => reply.status === "interested"));
  const replied = keysOf(replies);
  const contacted = keysOf(firstEmails.filter(({ status }) => status === "sent")).union(replied);
  const shortlisted = keysOf(matches.filter(({ decision }) => decision === "shortlisted")).union(contacted);
  const surfaced = keysOf(matches).union(shortlisted);
  const steps = { surfaced, shortlisted, contacted, replied, interested };

  const count = (roleId) =>
    Object.fromEntries(
      FUNNEL_STEPS.map((step) => [step, [...steps[step]].filter((key) => !roleId || key.startsWith(`${roleId} `)).length]),
    );
  return {
    total: count(),
    roles: roles.map(({ _id, title, status }) => ({ _id, title, status, ...count(String(_id)) })).filter((role) => role.surfaced),
  };
}

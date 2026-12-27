// The editor works with text. These functions turn a role into form text and back.

const DETAILS = ["title", "department", "location", "workMode", "currency", "description"];
const NUMBERS = ["minYears", "maxYears", "compMin", "compMax"];

let lastKey = 0;
export const newRequirement = (fields) => ({ key: ++lastKey, label: "", skill: "", kind: "must", weight: 2, ...fields });

export function toForm(role = {}) {
  return {
    ...Object.fromEntries([...DETAILS, ...NUMBERS].map((field) => [field, String(role[field] ?? "")])),
    requirements: (role.requirements ?? []).map(({ id, label, canonical, kind, weight }) =>
      newRequirement({ id, label, skill: canonical ?? "", kind, weight }),
    ),
  };
}

export function toRoleChanges(form) {
  return {
    ...Object.fromEntries(DETAILS.map((field) => [field, form[field].trim() || null])),
    ...Object.fromEntries(NUMBERS.map((field) => [field, form[field] === "" ? null : Number(form[field])])),
    title: form.title,
    description: form.description,
    requirements: form.requirements.map(({ id, label, skill, kind, weight }) => ({
      ...(id && { id }),
      label,
      skill: skill.trim() || null,
      kind,
      weight,
    })),
  };
}

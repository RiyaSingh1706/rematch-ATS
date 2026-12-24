const monthYear = new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });

const fullDate = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" });

export function formatDate(value) {
  return value ? fullDate.format(new Date(value)) : "";
}

export function formatMonth(value) {
  return value ? monthYear.format(new Date(value)) : "";
}

export function daysSince(value) {
  return Math.floor((Date.now() - new Date(value).getTime()) / 86_400_000);
}

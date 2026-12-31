const monthYear = new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });

const fullDate = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" });

// A moment, such as when an email goes out, is shown in the time of the person who looks at it.
const dateTime = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export function formatDateTime(value) {
  return value ? dateTime.format(new Date(value)) : "";
}

export function formatDate(value) {
  return value ? fullDate.format(new Date(value)) : "";
}

export function formatMonth(value) {
  return value ? monthYear.format(new Date(value)) : "";
}

export function daysSince(value) {
  return Math.floor((Date.now() - new Date(value).getTime()) / 86_400_000);
}

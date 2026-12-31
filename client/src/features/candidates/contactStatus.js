import { daysSince, formatDate } from "../../lib/format.js";

const COOLDOWN_DAYS = 90;

// Can we write to this person? The strictest reason wins.
export function contactStatus({ doNotContact, hasConductFlag, consent, engagement, lastContactedAt, contactAfter }) {
  if (doNotContact) return { label: "Do not contact", tone: "danger" };
  if (hasConductFlag) return { label: "Do not consider", tone: "danger" };
  if (engagement === "hired") return { label: "Already hired", tone: "neutral" };
  if (engagement === "active") return { label: "In a process now", tone: "neutral" };
  if (consent?.status === "withdrawn") return { label: "Consent withdrawn", tone: "danger" };
  if (consent?.expiresAt && daysSince(consent.expiresAt) >= 0) return { label: "Consent expired", tone: "warn" };
  if (contactAfter && new Date(contactAfter) > Date.now()) return { label: `Asked to wait until ${formatDate(contactAfter)}`, tone: "warn" };
  if (lastContactedAt) {
    const days = daysSince(lastContactedAt);
    if (days < COOLDOWN_DAYS) {
      return { label: days < 1 ? "Contacted today" : `Contacted ${days}d ago`, tone: "warn" };
    }
  }
  if (consent?.status !== "granted") return { label: "Consent unknown", tone: "neutral" };
  return { label: "OK to contact", tone: "accent" };
}

// The list gets these two from the server. The candidate page has the full history, so it works them out.
export function summariseHistory(applications) {
  const outcomes = applications.map((application) => application.outcome);
  return {
    engagement: outcomes.includes("hired") ? "hired" : outcomes.includes("active") ? "active" : null,
    hasConductFlag: applications.some((application) => application.blocker?.type === "conduct"),
  };
}

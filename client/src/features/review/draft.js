// The form works with text only. These two functions turn a candidate into form text and back.

const toMonth = (date) => date?.slice(0, 7) ?? "";
const toLines = (text) => text.split("\n").map((line) => line.trim()).filter(Boolean);

let lastKey = 0;
// React needs a fixed name for every row, also after another row is removed.
export const withKey = (row) => ({ key: ++lastKey, ...row });

export const EMPTY_JOB = { title: "", company: "", start: "", end: "", highlights: "" };

export function toDraft({ name, email, phone, location, currentTitle, profile }) {
  return {
    name,
    email,
    phone: phone ?? "",
    location: location ?? "",
    currentTitle: currentTitle ?? "",
    summary: profile?.summary ?? "",
    totalYears: String(profile?.totalYears ?? ""),
    skills: (profile?.skills ?? []).map(({ name, quote }) => withKey({ name, quote: quote ?? "" })),
    jobs: (profile?.experience ?? []).map((job) =>
      withKey({
        title: job.title,
        company: job.company,
        start: toMonth(job.start),
        end: toMonth(job.end),
        highlights: job.highlights.join("\n"),
      }),
    ),
    education: (profile?.education ?? []).join("\n"),
  };
}

export function toChanges({ summary, totalYears, skills, jobs, education, ...details }) {
  return {
    ...details,
    profile: {
      summary,
      ...(totalYears !== "" && { totalYears: Number(totalYears) }),
      skills: skills.map(({ name, quote }) => ({ name, quote })),
      experience: jobs.map(({ title, company, start, end, highlights }) => ({
        title,
        company,
        ...(start && { start }),
        ...(end && { end }),
        highlights: toLines(highlights),
      })),
      education: toLines(education),
    },
  };
}

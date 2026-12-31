import { describe, expect, test } from "vitest";
import { findExclusion } from "../src/matching/eligibility.js";
import { buildMail, missingSettings } from "../src/outreach/mail.js";
import { followUpDate, limitEndsAt } from "../src/outreach/schedule.js";
import { readSmtpProblem } from "../src/outreach/smtpProblem.js";

const day = (n, hour = 9) => new Date(Date.UTC(2027, 0, n, hour));

describe("when a follow-up goes out", () => {
  const firstSentAt = day(1);

  test("4 and 10 days after the first email", () => {
    expect(followUpDate({ step: 2, firstSentAt, now: day(1) })).toEqual(day(5));
    expect(followUpDate({ step: 3, firstSentAt, now: day(1) })).toEqual(day(11));
  });

  test("approved too late, it goes out now and not in the past", () => {
    expect(followUpDate({ step: 2, firstSentAt, now: day(8) })).toEqual(day(8));
  });

  test("never within 2 days of the email before it", () => {
    expect(followUpDate({ step: 3, firstSentAt, lastSentAt: day(10), now: day(11) })).toEqual(day(12));
  });
});

describe("the daily limit", () => {
  const now = day(2, 12);

  test("there is room while fewer emails than the limit went out in 24 hours", () => {
    expect(limitEndsAt({ sentTimes: [], limit: 2, now })).toBeNull();
    expect(limitEndsAt({ sentTimes: [day(2, 10), day(1, 11)], limit: 2, now })).toBeNull(); // one is older than a day
  });

  test("when it is full, it says when there is room again", () => {
    expect(limitEndsAt({ sentTimes: [day(2, 10), day(1, 15)], limit: 2, now })).toEqual(day(2, 15));
    // Three went out and only two may, so two of them have to get old first.
    expect(limitEndsAt({ sentTimes: [day(1, 15), day(2, 10), day(1, 20)], limit: 2, now })).toEqual(day(2, 20));
  });
});

const settings = {
  SEND_MODE: "test", TEST_INBOX: "inbox@example.net", MAIL_FROM: "jobs@northlane.example",
  COMPANY_NAME: "Northlane", CLIENT_URL: "http://localhost:5173",
  SMTP_HOST: "smtp.example.net", SMTP_USER: "u", SMTP_PASS: "p",
};
const message = { _id: "abc", version: 3, subject: "A Java role", body: "Hi Asha,", unsubscribeToken: "tok" };
const candidate = { name: "Asha Rao", email: "asha@example.com" };
const build = (changes) => buildMail({ message, candidate, settings, ...changes });

describe("the email that leaves", () => {
  test("in test mode it never goes to the candidate, and the subject says so", () => {
    expect(build().to).toBe("inbox@example.net");
    expect(build().subject).toBe("[TEST for asha@example.com] A Java role");
  });

  test("anything but live mode counts as test mode", () => {
    expect(build({ settings: { ...settings, SEND_MODE: undefined } }).to).toBe("inbox@example.net");
  });

  test("the opt-out link is in the text and in the headers", () => {
    const link = "http://localhost:5173/opt-out/tok";
    expect(build().text).toContain(link);
    expect(build().list.unsubscribe.url).toBe(link);
  });

  test("the opt-out link can be clicked, and typed HTML stays plain text", () => {
    const { html } = build({ message: { ...message, body: "Hi <b>Asha</b>,\n\nR&D & more" } });
    expect(html).toContain('<a href="http://localhost:5173/opt-out/tok" target="_blank">');
    expect(html).toContain("Hi &lt;b&gt;Asha&lt;/b&gt;,</p>");
    expect(html).toContain("R&amp;D &amp; more");
  });

  test("a follow-up belongs to the conversation of the first email", () => {
    expect(build()).not.toHaveProperty("inReplyTo");
    expect(build({ firstMailId: "<first@x>" })).toMatchObject({ inReplyTo: "<first@x>", references: ["<first@x>"] });
  });

  test("it names every missing setting", () => {
    expect(missingSettings(settings)).toEqual([]);
    expect(missingSettings({ ...settings, TEST_INBOX: "", SMTP_PASS: "" })).toEqual(["SMTP_PASS", "TEST_INBOX"]);
  });
});

describe("what a mail error means", () => {
  test.each([
    ["wrong password", { code: "EAUTH", responseCode: 535 }, false, "permanent"],
    ["no internet", { code: "ESOCKET" }, false, "temporary"],
    ["address refused", { responseCode: 550, response: "550 no such user" }, true, "permanent"],
    ["too fast", { responseCode: 550, response: "550 too many emails per second" }, true, "temporary"],
    ["server busy", { responseCode: 451, response: "451 later" }, true, "temporary"],
    ["the line broke while sending", { code: "ECONNECTION" }, true, "unknown"],
  ])("%s", (name, err, hadContact, kind) => {
    expect(readSmtpProblem(err, { hadContact }).kind).toBe(kind);
  });
});

test("someone who said 'not now' is left out until the day they named", () => {
  const person = { applications: [], candidate: { contactAfter: day(10) } };
  expect(findExclusion({ ...person, now: day(9) })).toBe("asked_to_wait");
  expect(findExclusion({ ...person, now: day(11) })).toBeNull();
});

import { buildFooter } from "./footer.js";

/**
 * The email exactly as it leaves. In test mode it goes to the test inbox, and the subject says who
 * would have received it. "settings" is the env, so this stays a plain function that is easy to test.
 */
export function buildMail({ message, candidate, firstMailId, settings }) {
  const isLive = settings.SEND_MODE === "live";
  const domain = settings.MAIL_FROM.split("@")[1];
  const optOutUrl = new URL(`/opt-out/${message.unsubscribeToken}`, settings.CLIENT_URL).href;
  return {
    from: { name: settings.COMPANY_NAME, address: settings.MAIL_FROM },
    to: isLive ? { name: candidate.name, address: candidate.email } : settings.TEST_INBOX,
    subject: isLive ? message.subject : `[TEST for ${candidate.email}] ${message.subject}`,
    text: `${message.body}\n\n${buildFooter(settings.CLIENT_URL, message.unsubscribeToken)}\n`,
    messageId: `<${message._id}.${message.version}@${domain}>`,
    // Puts a follow-up in the same conversation as the first email.
    ...(firstMailId && { inReplyTo: firstMailId, references: [firstMailId] }),
    // Email apps can show their own "Unsubscribe" button with this.
    list: { unsubscribe: { url: optOutUrl } },
  };
}

/** The settings that are still missing before anything can be sent. */
export function missingSettings(settings) {
  const needed = ["COMPANY_NAME", "SMTP_HOST", "SMTP_USER", "SMTP_PASS", "MAIL_FROM"];
  if (settings.SEND_MODE !== "live") needed.push("TEST_INBOX");
  return needed.filter((name) => !settings[name]);
}

const TOO_FAST = /too many|rate limit|try again/i;

/**
 * What a mail error means for us. "temporary" is worth another try. "unknown" means the email may have
 * arrived, so it must never be sent again by itself.
 */
export function readSmtpProblem(err, { hadContact }) {
  const { code, responseCode, response = "" } = err;
  if (code === "EAUTH") {
    return { kind: "permanent", code: "MAIL_LOGIN", message: "The mail server did not accept the login. Check SMTP_USER and SMTP_PASS in server/.env." };
  }
  // The server answered with a clear no, so nothing was delivered.
  if (responseCode >= 500 && !TOO_FAST.test(response)) {
    return { kind: "permanent", code: "MAIL_REFUSED", message: `The mail server refused this email: ${response.slice(0, 200)}` };
  }
  if (responseCode) {
    return { kind: "temporary", code: "MAIL_BUSY", message: "The mail server is busy." };
  }
  if (!hadContact) {
    return { kind: "temporary", code: "MAIL_UNREACHABLE", message: "The mail server can not be reached. Check SMTP_HOST, SMTP_PORT and your internet." };
  }
  return { kind: "unknown", ...MAYBE_SENT };
}

export const MAYBE_SENT = {
  code: "MAYBE_SENT",
  message: "The connection broke while this email was leaving, so it may have arrived. Look in the inbox before you send it again.",
};

import nodemailer from "nodemailer";
import { env } from "../config/env.js";
import { AppError } from "../middleware/errors.js";
import { readSmtpProblem } from "../outreach/smtpProblem.js";

const SECOND = 1000;
const isThisComputer = ["localhost", "127.0.0.1"].includes(env.SMTP_HOST);

const transport = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  secure: env.SMTP_PORT === 465,
  requireTLS: !isThisComputer, // never send the password over an open line
  auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
  connectionTimeout: 10 * SECOND,
  greetingTimeout: 10 * SECOND,
  socketTimeout: 30 * SECOND,
});

export class MailError extends AppError {
  constructor({ kind, code, message }) {
    super(502, code, message);
    this.canRetry = kind === "temporary";
    this.maybeSent = kind === "unknown";
  }
}

/** Sends one email. An error says if we may try again, and if the email may have arrived after all. */
export async function sendMail(mail) {
  try {
    await transport.verify(); // logs in without sending, so a problem here can never mean "maybe sent"
  } catch (err) {
    throw new MailError(readSmtpProblem(err, { hadContact: false }));
  }
  try {
    const info = await transport.sendMail(mail);
    return { mailId: info.messageId, previewUrl: nodemailer.getTestMessageUrl(info) || undefined };
  } catch (err) {
    throw new MailError(readSmtpProblem(err, { hadContact: true }));
  }
}

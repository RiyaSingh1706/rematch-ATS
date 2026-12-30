/**
 * The end of every email. Code adds it, not AI and not the recruiter, so nobody can forget
 * the opt-out link or take it out.
 */
export const buildFooter = (clientUrl, token) =>
  [
    'Not interested, or not the right time? Reply "no thanks" and that is fine.',
    `If you never want to hear from us again, opt out here: ${new URL(`/opt-out/${token}`, clientUrl)}`,
  ].join("\n");

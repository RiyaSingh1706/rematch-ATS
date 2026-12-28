import { AppError } from "../middleware/errors.js";

const SECOND = 1000;
export const MAX_ATTEMPTS = 5;

/** Is it worth trying this job again? AI errors say so themselves. Our own errors will not change. */
export function willRetry(err, attempts) {
  const canRetry = err.canRetry ?? !(err instanceof AppError);
  return canRetry && attempts < MAX_ATTEMPTS;
}

/** Waits 15 seconds, then 30, 60 and 120. A reached limit needs at least a minute to clear. */
export function waitBeforeRetry(code, attempts) {
  const wait = 15 * SECOND * 2 ** (attempts - 1);
  return code === "AI_BUSY" ? Math.max(wait, 60 * SECOND) : wait;
}

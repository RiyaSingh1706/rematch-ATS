import { readSession } from "../services/authService.js";
import { AppError } from "./errors.js";

export const SESSION_COOKIE = "rematch_session";

// Put this before any route that needs a signed-in person.
export async function requireAuth(req, res, next) {
  const user = await readSession(req.cookies[SESSION_COOKIE]);
  if (!user) throw new AppError(401, "NOT_SIGNED_IN", "Please sign in to continue.");
  req.user = user;
  next();
}

// Use after requireAuth, for example: router.delete("/:id", requireRole("admin"), ...)
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      throw new AppError(403, "NOT_ALLOWED", "Your account is not allowed to do this.");
    }
    next();
  };
}

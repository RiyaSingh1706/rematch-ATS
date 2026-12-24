import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { env } from "../config/env.js";
import { requireAuth, SESSION_COOKIE } from "../middleware/requireAuth.js";
import { checkLogin, createSession, publicUser } from "../services/authService.js";

// httpOnly: code in the page cannot read the cookie, so a script cannot steal it.
// sameSite: other websites cannot use it to send requests in your name.
const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: env.NODE_ENV === "production",
  path: "/",
};

const loginSchema = z.strictObject({
  email: z.string().trim().toLowerCase().max(200).pipe(z.email("is not a valid email address")),
  password: z.string().min(1, "is missing").max(200),
  remember: z.boolean().default(false),
});

// Stops someone from guessing passwords all day. Only wrong attempts count.
const loginLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    error: { code: "TOO_MANY_ATTEMPTS", message: "Too many wrong attempts. Wait 15 minutes, then try again." },
  },
});

export const authRouter = Router();

authRouter.post("/login", loginLimit, async (req, res) => {
  const { email, password, remember } = loginSchema.parse(req.body);
  const user = await checkLogin(email, password);
  const { token, maxAge } = createSession(user, remember);
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge });
  res.json({ user: publicUser(user) });
});

authRouter.post("/logout", (req, res) => {
  res.clearCookie(SESSION_COOKIE, cookieOptions);
  res.json({ ok: true });
});

authRouter.get("/me", requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

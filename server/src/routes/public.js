import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { AppError } from "../middleware/errors.js";
import { getOptOut, optOut } from "../services/optOutService.js";

// Everything here works without an account, so it gives away as little as possible.
const limit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: { code: "TOO_MANY_REQUESTS", message: "Too many requests. Wait 15 minutes, then try again." } },
});

const tokenSchema = z.string().regex(/^[\w-]{43}$/); // 32 random bytes

function readToken({ token }) {
  const result = tokenSchema.safeParse(token);
  if (!result.success) throw new AppError(404, "LINK_NOT_FOUND", "This link does not work any more.");
  return result.data;
}

export const publicRouter = Router();
publicRouter.use(limit);

// Mail scanners open every link in an email, so GET only looks. POST does the opt-out.
publicRouter.get("/opt-out/:token", async (req, res) => {
  res.json(await getOptOut(readToken(req.params)));
});

publicRouter.post("/opt-out/:token", async (req, res) => {
  res.json(await optOut(readToken(req.params)));
});

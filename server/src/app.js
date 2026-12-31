import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { isDatabaseUp } from "./config/db.js";
import { env } from "./config/env.js";
import { errorHandler, notFound } from "./middleware/errors.js";
import { requireAuth } from "./middleware/requireAuth.js";
import { analyticsRouter } from "./routes/analytics.js";
import { applicationsRouter } from "./routes/applications.js";
import { authRouter } from "./routes/auth.js";
import { candidatesRouter } from "./routes/candidates.js";
import { outreachRouter } from "./routes/emails.js";
import { evaluationRouter } from "./routes/evaluation.js";
import { jobsRouter } from "./routes/jobs.js";
import { matchesRouter } from "./routes/matches.js";
import { matchRunsRouter } from "./routes/matchRuns.js";
import { publicRouter } from "./routes/public.js";
import { rolesRouter } from "./routes/roles.js";
import { checkAi } from "./services/aiClient.js";

export const app = express();

app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

app.get("/", (req, res) => {
  res.json({ name: "Rematch API", health: "/api/health" });
});

app.get("/api/health", async (req, res) => {
  const database = isDatabaseUp() ? "up" : "down";
  const ai = await checkAi();
  // Most of the app works without the AI service, so only a missing database is a failure.
  res.status(database === "up" ? 200 : 503).json({ server: "up", database, ai });
});

app.use("/api/auth", authRouter);
app.use("/api/public", publicRouter); // for candidates, who have no account

// Everything below this line needs a signed-in person.
app.use("/api", requireAuth);
app.use("/api/candidates", candidatesRouter);
app.use("/api/applications", applicationsRouter);
app.use("/api/jobs", jobsRouter);
app.use("/api/roles", rolesRouter);
app.use("/api/match-runs", matchRunsRouter);
app.use("/api/matches", matchesRouter);
app.use("/api/outreach", outreachRouter);
app.use("/api/analytics", analyticsRouter);
app.use("/api/evaluation", evaluationRouter);

app.use(notFound);
app.use(errorHandler);

import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { isDatabaseUp } from "./config/db.js";
import { env } from "./config/env.js";
import { errorHandler, notFound } from "./middleware/errors.js";
import { requireAuth } from "./middleware/requireAuth.js";
import { applicationsRouter } from "./routes/applications.js";
import { authRouter } from "./routes/auth.js";
import { candidatesRouter } from "./routes/candidates.js";
 
export const app = express();
 
app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
 
app.get("/", (req, res) => {
  res.json({ name: "Rematch API", health: "/api/health" });
});
 
app.get("/api/health", (req, res) => {
  const database = isDatabaseUp() ? "up" : "down";
  res.status(database === "up" ? 200 : 503).json({ server: "up", database });
});
 
app.use("/api/auth", authRouter);
 
// Everything below this line needs a signed-in person.
app.use("/api", requireAuth);
app.use("/api/candidates", candidatesRouter);
app.use("/api/applications", applicationsRouter);
 
app.use(notFound);
app.use(errorHandler);
 
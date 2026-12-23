import cors from "cors";
import express from "express";
import helmet from "helmet";
import { isDatabaseUp } from "./config/db.js";
import { env } from "./config/env.js";
import { errorHandler, notFound } from "./middleware/errors.js";
import { applicationsRouter } from "./routes/applications.js";
import { candidatesRouter } from "./routes/candidates.js";

export const app = express();

app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.use(express.json({ limit: "1mb" }));

app.get("/", (req, res) => {
  res.json({ name: "Rematch API", health: "/api/health", candidates: "/api/candidates" });
});

app.get("/api/health", (req, res) => {
  const database = isDatabaseUp() ? "up" : "down";
  res.status(database === "up" ? 200 : 503).json({ server: "up", database });
});

app.use("/api/candidates", candidatesRouter);
app.use("/api/applications", applicationsRouter);

app.use(notFound);
app.use(errorHandler);

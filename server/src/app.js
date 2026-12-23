import cors from "cors";
import express from "express";
import helmet from "helmet";
import { isDatabaseUp } from "./config/db.js";
import { env } from "./config/env.js";
import { errorHandler, notFound } from "./middleware/errors.js";

export const app = express();

app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (req, res) => {
  const database = isDatabaseUp() ? "up" : "down";
  res.status(database === "up" ? 200 : 503).json({ server: "up", database });
});

app.use(notFound);
app.use(errorHandler);
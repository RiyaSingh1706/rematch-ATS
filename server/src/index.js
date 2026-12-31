import { app } from "./app.js";
import { connectDatabase } from "./config/db.js";
import { env } from "./config/env.js";
import { startEmbedder } from "./jobs/embedder.js";
import { startWorker } from "./jobs/worker.js";
import { Application } from "./models/Application.js";
import { AuditLog } from "./models/AuditLog.js";
import { BackgroundJob } from "./models/BackgroundJob.js";
import { Candidate } from "./models/Candidate.js";
import { Match } from "./models/Match.js";
import { MatchRun } from "./models/MatchRun.js";
import { Outreach } from "./models/Outreach.js";
import { Role } from "./models/Role.js";
import { User } from "./models/User.js";

try {
  await connectDatabase();
  console.log("Database connected");
} catch (err) {
  console.error(`Could not connect to MongoDB: ${err.message}`);
  process.exit(1);
}

try {
  // Creates the collections and waits until their indexes are ready.
  await Promise.all(
    [Candidate, Application, User, BackgroundJob, Role, MatchRun, Match, Outreach, AuditLog].map((model) => model.init()),
  );
  console.log("Models ready: candidates, applications, users, jobs, roles, matches, outreach, audit log");
} catch (err) {
  console.error(`Could not prepare the models: ${err.message}`);
  process.exit(1);
}

startWorker();
startEmbedder();

// While we build, only this computer can reach the server. This changes when we go live.
app.listen(env.PORT, "127.0.0.1", (err) => {
  if (err) {
    console.error(`Could not start the server: ${err.message}`);
    process.exit(1);
  }
  console.log(`Server running at http://localhost:${env.PORT}`);
});

import { app } from "./app.js";
import { connectDatabase } from "./config/db.js";
import { env } from "./config/env.js";
import { Application } from "./models/Application.js";
import { Candidate } from "./models/Candidate.js";

try {
  await connectDatabase();
  console.log("Database connected");
} catch (err) {
  console.error(`Could not connect to MongoDB: ${err.message}`);
  process.exit(1);
}

try {
  // Creates the collections and waits until their indexes are ready.
  await Promise.all([Candidate.init(), Application.init()]);
  console.log("Models ready: candidates, applications");
} catch (err) {
  console.error(`Could not prepare the models: ${err.message}`);
  process.exit(1);
}

// There is no login yet, so only this computer can reach the server.
app.listen(env.PORT, "127.0.0.1", (err) => {
  if (err) {
    console.error(`Could not start the server: ${err.message}`);
    process.exit(1);
  }
  console.log(`Server running at http://localhost:${env.PORT}`);
});
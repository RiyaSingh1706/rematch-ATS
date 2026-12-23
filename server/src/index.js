import { app } from "./app.js";
import { connectDatabase } from "./config/db.js";
import { env } from "./config/env.js";

try {
  await connectDatabase();
  console.log("Database connected");
} catch (err) {
  console.error(`Could not connect to MongoDB: ${err.message}`);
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
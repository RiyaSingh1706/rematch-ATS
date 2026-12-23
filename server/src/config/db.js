
import dns from "node:dns";
import mongoose from "mongoose";
import { env } from "./env.js";

// Use Google's DNS resolver because the
// default Node.js DNS resolver is failing.
dns.setServers(["8.8.8.8"]);

export async function connectDatabase() {
  await mongoose.connect(env.MONGODB_URI, {
    dbName: "rematch",
    serverSelectionTimeoutMS: 15000,
  });

  console.log("MongoDB connection established");
}

export function isDatabaseUp() {
  return (
    mongoose.connection.readyState ===
    mongoose.ConnectionStates.connected
  );
}

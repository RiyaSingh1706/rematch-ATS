// Creates an account, or gives an existing one a new password: npm run create-user
import mongoose from "mongoose";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { z } from "zod";
import { connectDatabase } from "../config/db.js";
import { ROLES, User } from "../models/User.js";
import { hashPassword } from "../services/authService.js";

// While isHidden is true, nothing you type is shown on the screen.
let isHidden = false;
const output = new Writable({
  write(chunk, encoding, done) {
    if (!isHidden) process.stdout.write(chunk, encoding);
    done();
  },
});
const terminal = createInterface({ input: process.stdin, output, terminal: true });

async function ask(question, schema) {
  for (;;) {
    const result = schema.safeParse((await terminal.question(question)).trim());
    if (result.success) return result.data;
    console.log(`  ${result.error.issues[0].message}`);
  }
}

async function askHidden(question) {
  process.stdout.write(question);
  isHidden = true;
  const answer = await terminal.question("");
  isHidden = false;
  process.stdout.write("\n");
  return answer;
}

async function askPassword() {
  for (;;) {
    const password = await askHidden("Password (at least 10 characters, it stays hidden while you type): ");
    if (password.length < 10) console.log("  Use at least 10 characters.");
    else if (Buffer.byteLength(password) > 72) console.log("  Use at most 72 characters.");
    else if ((await askHidden("Type it again: ")) !== password) console.log("  The two did not match. Try again.");
    else return password;
  }
}

try {
  await connectDatabase();
  await User.init();

  const email = await ask("Your email: ", z.string().toLowerCase().pipe(z.email("That is not a valid email address.")));
  const existing = await User.findOne({ email });

  if (existing) {
    const answer = await ask(
      `${email} already has an account. Set a new password? (yes/no): `,
      z.enum(["yes", "no"], { error: "Type yes or no." }),
    );
    if (answer === "yes") {
      existing.passwordHash = await hashPassword(await askPassword());
      existing.sessionVersion += 1;
      await existing.save();
      console.log("Password changed. Any open sessions were signed out.");
    }
  } else {
    const name = await ask("Your name: ", z.string().min(1, "Type a name.").max(120));
    const role = await ask(
      "Role, admin or recruiter (press Enter for admin): ",
      z.string().transform((value) => value.toLowerCase() || "admin").pipe(z.enum(ROLES, { error: "Type admin or recruiter." })),
    );
    await User.create({ name, email, role, passwordHash: await hashPassword(await askPassword()) });
    console.log(`Account created for ${email} (${role}). You can sign in now.`);
  }
} catch (error) {
  console.error(`That did not work: ${error.message}`);
  process.exitCode = 1;
} finally {
  terminal.close();
  await mongoose.disconnect();
}

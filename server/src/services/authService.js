import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { AppError } from "../middleware/errors.js";
import { User } from "../models/User.js";

const HOUR = 60 * 60;
const SHORT_SESSION = 12 * HOUR;
const LONG_SESSION = 30 * 24 * HOUR; // "Remember me"

// Compared against when the email is unknown, so both cases take the same time
// and nobody can find out which emails have an account.
const DUMMY_HASH = bcrypt.hashSync("no user has this password", 12);

export const hashPassword = (password) => bcrypt.hash(password, 12);

export const publicUser = ({ _id, name, email, role }) => ({ id: String(_id), name, email, role });

export async function checkLogin(email, password) {
  const user = await User.findOne({ email }).select("+passwordHash");
  const isCorrect = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !isCorrect) {
    throw new AppError(401, "WRONG_LOGIN", "The email or password is not correct.");
  }
  return user;
}

export function createSession(user, remember) {
  const seconds = remember ? LONG_SESSION : SHORT_SESSION;
  const token = jwt.sign({ version: user.sessionVersion }, env.JWT_SECRET, {
    subject: String(user._id),
    expiresIn: seconds,
  });
  // Without maxAge the browser forgets the cookie when it is closed.
  return { token, maxAge: remember ? seconds * 1000 : undefined };
}

// Returns the signed-in user, or null if the session is missing, changed, expired or cancelled.
export async function readSession(token) {
  if (!token) return null;
  let session;
  try {
    session = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });
  } catch {
    return null;
  }
  const user = await User.findById(session.sub);
  return user && user.sessionVersion === session.version ? user : null;
}

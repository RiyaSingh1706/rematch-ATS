import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ quiet: true });

const optionalEmail = z.union([z.literal(""), z.email("should be only an email address")]).default("");

const schema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().regex(/^mongodb(\+srv)?:\/\//, "must start with mongodb:// or mongodb+srv://"),
  CLIENT_URL: z.url().default("http://localhost:5173"),
  JWT_SECRET: z
    .string({ error: "is missing. It should be a long random text" })
    .min(32, "must be at least 32 characters long"),
  AI_SERVICE_URL: z.url().default("http://127.0.0.1:8000"),
  INTERNAL_API_KEY: z
    .string({ error: "is missing. It should be the same long text as in ai/.env" })
    .min(32, "must be at least 32 characters long"),
  // The name in every email. It can stay empty until you write the first one.
  COMPANY_NAME: z.string().trim().max(80).default(""),
  COOLDOWN_DAYS: z.coerce.number().int().min(0).default(90), // days before we may contact someone again

  // Email. The app also starts without these, but then nothing can be sent.
  SEND_MODE: z.enum(["test", "live"]).default("test"), // test = every email goes to TEST_INBOX
  TEST_INBOX: optionalEmail,
  SMTP_HOST: z.string().trim().default(""),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().trim().default(""),
  SMTP_PASS: z.string().default(""),
  MAIL_FROM: optionalEmail,
  DAILY_SEND_LIMIT: z.coerce.number().int().min(1).default(50),
});

const result = schema.safeParse(process.env);

if (!result.success) {
  console.error("Check your server/.env file:");
  for (const issue of result.error.issues) {
    console.error(`  ${issue.path.join(".")}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = result.data;

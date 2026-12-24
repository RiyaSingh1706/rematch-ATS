import { env } from "../config/env.js";

const HEALTH_TIMEOUT_MS = 2000;

/** Asks the AI service if it is running. Never throws, because the app must work without it. */
export async function checkAi() {
  try {
    const response = await fetch(new URL("/health", env.AI_SERVICE_URL), {
      headers: { "x-internal-key": env.INTERNAL_API_KEY },
      signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS),
    });
    if (response.status === 401) return "wrong key";
    return response.ok ? "up" : "down";
  } catch {
    return "down";
  }
}

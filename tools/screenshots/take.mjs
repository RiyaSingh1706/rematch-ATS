// Takes the screenshots for the README from the app that runs on this computer.
// You sign in by yourself in the window that opens. The script only looks at pages and changes nothing in the app.
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const APP = process.env.APP_URL ?? "http://localhost:5173";
const API = process.env.API_URL ?? "http://localhost:5000/api";
const FOLDER = fileURLToPath(new URL("../../docs/images/", import.meta.url));
const TEN_MINUTES = 10 * 60 * 1000;

// Uses the browser that is already installed, so there is nothing big to download.
async function openBrowser() {
  for (const channel of ["chrome", "msedge"]) {
    try {
      return await chromium.launch({ channel, headless: false });
    } catch {
      // Not installed. Try the next one.
    }
  }
  throw new Error("Chrome or Edge is needed for this.");
}

const browser = await openBrowser();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, colorScheme: "light" });
const page = await context.newPage();

async function get(path) {
  const response = await context.request.get(API + path);
  if (!response.ok()) throw new Error(`${path} answered ${response.status()}. Are the server and the client running?`);
  return response.json();
}

async function signIn() {
  await page.goto(`${APP}/login`);
  console.log("Sign in, in the window that just opened. Then leave that window alone.");
  await page.waitForURL((url) => url.pathname !== "/login", { timeout: TEN_MINUTES });
  const [{ user }, sending] = await Promise.all([get("/auth/me"), get("/outreach/sending")]);
  // These go on GitHub, where everyone can read them.
  return [
    [user.email, "recruiter@example.com"],
    [sending.testInbox, "the test inbox"],
    [user.name, "Demo Recruiter"],
  ].filter(([text]) => text);
}

/** Changes your name and addresses on the page, just before the picture. Nothing is saved. */
const hidePrivateText = (pairs) =>
  page.evaluate((pairs) => {
    const clean = (text) => pairs.reduce((result, [from, to]) => result.replaceAll(from, to), text).replace(/\/opt-out\/[\w-]+/g, "/opt-out/...");
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const text = clean(node.data);
      if (text !== node.data) node.data = text;
    }
    for (const field of document.querySelectorAll("input[type=text], textarea")) {
      const text = clean(field.value);
      if (text !== field.value) field.value = text;
    }
  }, pairs);

async function setTheme(theme) {
  await page.evaluate((theme) => localStorage.setItem("theme", theme), theme);
}

/** The open role where the most has happened, so the pictures are not empty. */
async function findBusiestRole() {
  const { funnel } = await get("/analytics/overview");
  const open = funnel.roles.filter(({ status }) => status === "open");
  const [role] = open.sort((a, b) => b.contacted - a.contacted || b.shortlisted - a.shortlisted || b.surfaced - a.surfaced);
  if (!role) throw new Error("No open role has matches yet. Open a role and click Find matches first.");
  return role;
}

/** An email that waits for approval shows the checks. Without one, any email is fine. */
async function findEmail() {
  for (const queue of ["ready", "approved", "scheduled", "sent", "replied"]) {
    const { items } = await get(`/outreach?queue=${queue}`);
    if (!items.length) continue;
    const { messages } = items[0];
    return (messages.find(({ state }) => state === queue) ?? messages[0])._id;
  }
  return null;
}

await mkdir(FOLDER, { recursive: true });
let failed = 0;

try {
  const privateText = await signIn();

  async function take(name, path, waitFor, prepare) {
    try {
      await page.goto(APP + path);
      await page.locator(waitFor).first().waitFor({ timeout: 20_000 });
      await prepare?.();
      await page.waitForTimeout(1200); // charts finish moving
      await hidePrivateText(privateText);
      await page.screenshot({ path: `${FOLDER}${name}.png` });
      console.log(`Saved docs/images/${name}.png`);
    } catch (error) {
      failed += 1;
      console.error(`Could not take ${name}.png: ${error.message.split("\n")[0]}`);
    }
  }

  const role = await findBusiestRole();
  const email = await findEmail();

  await setTheme("light");
  await take("dashboard", "/", "text=Gaps in the pool");
  await take("matches", `/roles/${role._id}/matches`, "[data-match]");
  await take("why-this-score", `/roles/${role._id}/matches`, "[data-match]", async () => {
    await page.getByText("Why this score?").first().click();
    await page.locator("text=Should we contact them now?").first().waitFor();
  });
  if (email) {
    await take("email", `/outreach/${email}`, "section[aria-label=Email]");
  } else {
    failed += 1;
    console.error("Could not take email.png: there are no emails yet. Shortlist someone and click Write emails first.");
  }
  await take("evaluation", "/evaluation", "text=Which ranking finds the right people?");
  await setTheme("dark");
  await take("dashboard-dark", "/", "text=Gaps in the pool");
} catch (error) {
  failed += 1;
  console.error(error.message);
} finally {
  await browser.close();
}

console.log(failed ? "Some pictures are missing. Fix the lines above, then run this again." : "All 6 pictures are ready. Look at each one before you push.");
process.exitCode = failed ? 1 : 0;

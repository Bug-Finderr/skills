// Starter for a walkthrough video: one flow that several people share, a scene per step. Copy it next to your
// outputs and run with Node, not Bun: `node walkthrough.mjs` for the dark video, `--light` for the light one.
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// Absolute path of this skill's scripts folder.
const SCRIPTS = "<skill-dir>/scripts";
const { BASE, DESKTOP, launch, plainPage } = await import(pathToFileURL(`${SCRIPTS}/vlib.mjs`).href);
const { compose, press, ring, say, scene, unring } = await import(pathToFileURL(`${SCRIPTS}/walkthrough.mjs`).href);

const OUT = path.dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--light") ? "light" : "dark";
const browser = await launch();

// Sign each person in once, outside the recording, the way the project's seed or docs say.
async function signedIn(email) {
  const page = await plainPage(browser);
  // ...sign in as `email` on `${BASE}`...
  const state = await page.context().storageState();
  await page.context().close();
  return state;
}
const staff = await signedIn("staff@example.test");
const buyer = await signedIn("buyer@example.test");

// Each person gets a screen sized by `viewport` (a phone by default). Pass the states a scene returns to the next one.
await scene(
  browser,
  OUT,
  "1-open",
  [
    { key: "staff", label: "Volunteer", storageState: staff, viewport: DESKTOP },
    { key: "buyer", label: "Buyer", storageState: buyer },
  ],
  async ({ staff, buyer }) => {
    await Promise.all([staff.goto(`${BASE}/staff`), buyer.goto(`${BASE}/orders`)]);
    await Promise.all([
      say(staff, "Volunteers open <b>Staff → Counter</b>."),
      say(buyer, "Buyers see whether anyone is there: <b>Counter closed now</b>."),
    ]);
    await ring(buyer, buyer.getByText("Counter closed now"));
    await say(staff, "The volunteer arrives and taps <b>Start shift</b>.", 1600);
    await unring(buyer);
    await press(staff, staff.getByRole("button", { name: "Start shift" }));
    await say(buyer, "The buyer's page turns to <b>Counter open now</b> by itself.", 3000);
  },
);

const seconds = await compose(
  OUT,
  {
    intro: ["The counter", "How staff and buyers use it, step by step"],
    "1-open": ["Opening the counter", "Start shift when you arrive, End shift when you leave"],
    end: ["That's all", "Questions? Ask the tech team"],
  },
  path.join(OUT, `walkthrough-${theme}.mp4`),
  { theme },
);
await browser.close();
console.log(`walkthrough-${theme}.mp4, ${seconds}s`);

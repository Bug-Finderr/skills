// Starter for a walkthrough video: one action seen from two screens. Copy it next to your
// outputs and run with Node, not Bun: `node walkthrough.mjs` for the dark AV1 video, `--light` for the light one, `--codec <name>` for another format in vlib's CODECS.
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// Absolute path of this skill's scripts folder.
const SCRIPTS = "<skill-dir>/scripts";
const { BASE, codecArg, DESKTOP, launch, plainPage } = await import(pathToFileURL(`${SCRIPTS}/vlib.mjs`).href);
const { compose, press, ring, say, scene, unring } = await import(pathToFileURL(`${SCRIPTS}/walkthrough.mjs`).href);

const OUT = path.dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--light") ? "light" : "dark";
const codec = codecArg();
const { prepare } = await import(pathToFileURL(`${SCRIPTS}/voice.mjs`).href);
const opening = "This buyer is waiting for the counter to open.";
const start = "Watch their phone as I start my shift.";
const result = "They can order now, without refreshing the page.";
await prepare([opening, start, result]);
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
    await ring(buyer, buyer.getByText("Counter closed now"));
    await Promise.all([
      say(staff, "Staff → <b>Counter</b>", { narration: opening }),
      say(buyer, "<b>Counter closed now</b>", { narration: null }),
    ]);
    await unring(buyer);
    await Promise.all([
      say(staff, "Tap <b>Start shift</b>", { narration: start }),
      say(buyer, "Watch the <b>counter status</b>", { narration: null }),
      press(staff, staff.getByRole("button", { name: "Start shift" })),
    ]);
    await buyer.getByText("Counter open now").waitFor();
    await say(buyer, "<b>Counter open now</b>", { narration: result, ms: 3000 });
  },
);
await browser.close();

const seconds = await compose(
  OUT,
  { "1-open": null },
  path.join(OUT, `walkthrough-${theme}.mp4`),
  { theme, codec, subtitles: true },
);
console.log(`walkthrough-${theme}.mp4, ${seconds}s`);

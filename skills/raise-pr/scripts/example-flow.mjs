// Starter for one flow video; copy it next to your outputs. Run with Node, not Bun; `--hevc` encodes HEVC instead of AV1.
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// Absolute path of this skill's scripts/vlib.mjs.
const VLIB = "<skill-dir>/scripts/vlib.mjs";
const { consoleErrors, finishVideo, launch, plainPage, PHONE, recordedPage, say } = await import(
  pathToFileURL(VLIB).href
);

const OUT = path.dirname(fileURLToPath(import.meta.url));
const NAME = "flow-name";

const browser = await launch();

// Setup the viewer should not watch runs on a plain page.
const setup = await plainPage(browser);
await setup.context().close();

const page = await recordedPage(browser, OUT, NAME);
try {
  // Sign in and open the screen.
  await say(page, "What the viewer is looking at, in plain words.", 3000);
} finally {
  await finishVideo(page, OUT, NAME, { codec: process.argv.includes("--hevc") ? "hevc" : "av1" });
  await browser.close();
  console.log(consoleErrors.length ? consoleErrors.join("\n") : "no console errors");
}

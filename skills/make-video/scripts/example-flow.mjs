// Starter for one flow video; copy it next to your outputs. Run with Node, not Bun; `--codec <name>` swaps AV1 for another format in vlib's CODECS.
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// Absolute path of this skill's scripts/vlib.mjs.
const VLIB = "<skill-dir>/scripts/vlib.mjs";
const { codecArg, consoleErrors, finishVideo, launch, recordedPage, say } = await import(
  pathToFileURL(VLIB).href
);

const OUT = path.dirname(fileURLToPath(import.meta.url));
const NAME = "flow-name";
const { prepare } = await import(new URL("./voice.mjs", pathToFileURL(VLIB)));
const mistake = "Wait, that's the wrong date. I'll take it back.";
const fix = "There's my draft. I can fix the date before anyone sees it.";
await prepare([mistake, fix]);

const browser = await launch();

try {
  // This example expects a local test inbox with a draft and simulated delivery.
  const page = await recordedPage(browser, OUT, NAME);
  await page.context().setOffline(true);
  await page.goto(new URL("./outbox.html", import.meta.url).href);
  const button = (name) => page.getByRole("button", { name, exact: true });
  await say(page, "Rehearsal is Thursday", { ms: 1600 });
  await button("Send").click();
  await Promise.all([
    say(page, "Undo send", { narration: mistake }),
    page.waitForTimeout(1600).then(() => button("Undo").click()),
  ]);
  await page.getByText("Back in drafts").waitFor();
  await say(page, "Back in drafts", { narration: fix });
  await finishVideo(page, OUT, NAME, { codec: codecArg(), subtitles: true });
} finally {
  await browser.close();
  console.log(consoleErrors.length ? consoleErrors.join("\n") : "no console errors");
}

// Helpers for captioned browser videos. Run flow scripts with Node, not Bun.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { AUDIO, cue, duration, reportMisses, speechTail, voiceMix, writeSrt } from "./voice.mjs";

const CACHE = path.join(os.homedir(), ".bun/install/cache");
// bun keeps several playwright-core versions; take the newest.
const core = fs
  .readdirSync(CACHE)
  .filter((dir) => dir.startsWith("playwright-core@"))
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  .at(-1);
const { chromium } = await import(pathToFileURL(path.join(CACHE, core, "index.mjs")).href);

export const BASE = process.env.BASE_URL ?? "http://localhost:3000";
export const DESKTOP = { width: 1280, height: 800 };
export const PHONE = { width: 390, height: 844 };
export const isPhone = (viewport) => viewport.width < 768;
const device = (viewport) => ({ viewport, hasTouch: isPhone(viewport), isMobile: isPhone(viewport) });

const TAP_COLOR = "#ec008c";
// The white edge keeps the mark visible on dark pages.
const dot = (size, color) =>
  `width:${size}px;height:${size}px;border-radius:50%;border:3px solid ${color};box-shadow:0 0 0 1.5px #fff;` +
  `background:color-mix(in srgb, ${color} 35%, transparent);box-sizing:border-box`;

// say() captions replace Playwright's action titles.
const showActions = (touch, color) => ({
  duration: 800,
  cursor: touch ? "none" : "pointer",
  style: { point: dot(touch ? 40 : 28, color), title: "display:none" },
});

// Runs inside the page. The ripple and Playwright's marker layer are popovers, so an app's ::backdrop rules
// would dim the screen behind them. Re-added on each press in case the app replaces adopted stylesheets.
function hideMarkerBackdrops() {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync("[data-tap-ripple]::backdrop,x-pw-glass::backdrop{display:none!important}");
  const keep = () =>
    document.adoptedStyleSheets.includes(sheet) ||
    (document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]);
  keep();
  addEventListener("pointerdown", keep, true);
}

// Runs inside the page, so it gets the dot's style as an argument.
function ripple(look) {
  addEventListener(
    "pointerdown",
    (e) => {
      // A popover sits in the top layer, so the ripple also shows above an open <dialog>.
      const el = Object.assign(document.createElement("div"), { popover: "manual" });
      el.dataset.tapRipple = "";
      el.style.cssText =
        `position:fixed;inset:auto;margin:0;padding:0;overflow:visible;left:${e.clientX - 30}px;top:${e.clientY - 30}px;` +
        `${look};pointer-events:none`;
      document.documentElement.append(el);
      el.showPopover();
      const grow = el.animate(
        { transform: ["scale(.3)", "scale(1.4)"], opacity: [1, 0] },
        { duration: 600, easing: "ease-out" },
      );
      grow.onfinish = grow.oncancel = () => el.remove();
    },
    true,
  );
}

export const consoleErrors = [];
// Each recording's start time and the speech placed on it, for voice.
const takes = new WeakMap();

export function launch(args = []) {
  return chromium.launch({ channel: "chrome", args });
}

export function recordingDir(outDir, name) {
  const dir = path.join(outDir, name);
  if (!name || path.basename(name) !== name || name === "." || name === "..") throw new Error("Choose a single recording name.");
  if (!fs.mkdirSync(dir, { recursive: true })) throw new Error(`Saved take or existing folder in ${dir}. Choose a fresh name.`);
  return dir;
}

/** A page whose context records a video into `<outDir>/<name>/` until `finishVideo`. */
export async function recordedPage(browser, outDir, name, viewport = DESKTOP, color = TAP_COLOR) {
  const dir = recordingDir(outDir, name);
  const context = await browser.newContext({
    ...device(viewport),
    recordVideo: { dir, size: viewport, showActions: showActions(isPhone(viewport), color) },
  });
  await context.addInitScript(hideMarkerBackdrops);
  await context.addInitScript(ripple, dot(60, color));
  const page = await context.newPage();
  takes.set(page, { start: Date.now(), cues: [], labels: [] });
  page.setDefaultTimeout(25000);
  page.on("pageerror", (e) => consoleErrors.push(`[${name}] ${String(e).slice(0, 300)}`));
  page.on("console", (m) => m.type() === "error" && consoleErrors.push(`[${name}] ${m.text().slice(0, 300)}`));
  return page;
}

/** A page without video, for setup and cleanup. */
export async function plainPage(browser, viewport = DESKTOP) {
  const page = await (await browser.newContext(device(viewport))).newPage();
  page.setDefaultTimeout(25000);
  return page;
}

/** Show a caption with a numeric hold or { narration, ms, pause }. */
export async function say(page, text, timing) {
  const { voice, hold } = cue(text, timing, 2200, 800);
  await page
    .evaluate((t) => {
      let el = document.getElementById("__caption");
      if (!t) return el?.remove();
      if (!el) {
        el = document.createElement("div");
        el.id = "__caption";
        el.style.cssText =
          "position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:2147483647;max-width:90%;" +
          "background:rgba(10,10,20,.88);color:#fff;font:600 16px/1.35 system-ui,sans-serif;padding:10px 16px;" +
          "border-radius:8px;box-shadow:0 4px 18px rgba(0,0,0,.35);pointer-events:none;text-align:center";
        document.body.appendChild(el);
      }
      el.textContent = t;
    }, text)
    .catch(() => {});
  const take = takes.get(page);
  if (take) {
    const at = (Date.now() - take.start) / 1000;
    take.labels.push({ text, at, ms: hold });
    if (voice) take.cues.push({ ...voice, at });
  }
  await page.waitForTimeout(hold);
}

/** Puts the video's tap dot on a locator for a still. Dispose the result to remove it. */
export async function mark(page, locator, color = TAP_COLOR) {
  const b = await locator.boundingBox();
  const r = isPhone(page.viewportSize()) ? 20 : 14;
  await page.evaluate(hideMarkerBackdrops);
  return page.screencast.showOverlay(
    `<div style="position:absolute;left:${b.x + b.width / 2 - r}px;top:${b.y + b.height / 2 - r}px;${dot(2 * r, color)}"></div>`,
  );
}

export async function settle(page, extra = 900) {
  await page.waitForLoadState("domcontentloaded");
  await page
    .waitForFunction(() => document.querySelector("main") && !document.querySelector("main [aria-busy=true]"), null, {
      timeout: 20000,
    })
    .catch(() => {});
  await page.waitForTimeout(extra);
}

// SVT-AV1 prints a banner to stderr past ffmpeg -loglevel; SVT_LOG=1 keeps it to errors.
process.env.SVT_LOG ??= "1";
const CODECS = {
  av1: ["-c:v", "libsvtav1", "-preset", "6", "-crf", "44"],
  hevc: ["-c:v", "libx265", "-preset", "medium", "-crf", "26", "-tag:v", "hvc1", "-x265-params", "log-level=error"],
  h264: ["-c:v", "libx264", "-preset", "medium", "-crf", "24"],
};
// An NVIDIA card encodes at these qualities instead, which look like the CPU settings above.
const CARD_QUALITY = { av1: "37", hevc: "31", h264: "29" };
const cardWorks = {};

function cardEncoder(codec) {
  const args = ["-c:v", `${codec}_nvenc`, "-preset", "p7", "-multipass", "fullres", "-rc", "vbr", "-b:v", "0", "-cq", CARD_QUALITY[codec], "-temporal-aq", "1", "-rc-lookahead", "32", "-bf", "3"];
  if (codec === "hevc") args.push("-tag:v", "hvc1");
  cardWorks[codec] ??= spawnSync("ffmpeg", ["-loglevel", "quiet", "-f", "lavfi", "-i", "color=s=640x360:d=0.1", ...args, "-f", "null", "-"]).status === 0;
  return cardWorks[codec] ? args : null;
}

/** The value after `--codec` on the command line, or "av1". */
export function codecArg() {
  const i = process.argv.indexOf("--codec");
  return i < 0 ? "av1" : process.argv[i + 1];
}

/** ffmpeg arguments that encode on the graphics card, or on the CPU without a usable one. */
export function encoder(codec = "av1") {
  if (!CODECS[codec]) throw new Error(`--codec takes ${Object.keys(CODECS).join(", ")}, not ${codec}`);
  return [...(cardEncoder(codec) ?? CODECS[codec]), "-pix_fmt", "yuv420p", "-movflags", "+faststart"];
}

/** Closes the recording and saves it as `<outDir>/<name>.mp4`, in `codec` (see CODECS; AV1 by default). */
export async function finishVideo(page, outDir, name, { codec, subtitles = false, keepSource = false } = {}) {
  const video = page.video();
  const spoken = takes.get(page)?.cues ?? [];
  await page.context().close();
  const mix = spoken.length ? voiceMix(spoken, 1) : null;
  const audio = mix ? [...mix.inputs, "-filter_complex", mix.filter, "-map", "0:v", "-map", "[voice]", ...AUDIO, "-shortest"] : [];
  const raw = await video.path();
  const tail = mix && speechTail(spoken, duration(raw));
  if (tail) audio.push("-vf", tail);
  const args = ["-loglevel", "error", "-y", "-i", raw, ...audio, ...encoder(codec), path.join(outDir, `${name}.mp4`)];
  const r = spawnSync("ffmpeg", args, { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${r.stderr.slice(-400)}`);
  if (subtitles && spoken.length) writeSrt(path.join(outDir, `${name}.srt`), spoken);
  const dir = path.join(outDir, name);
  if (keepSource) {
    const cues = spoken.map((cue, i) => {
      const file = `voice-${i}.wav`;
      fs.copyFileSync(cue.file, path.join(dir, file));
      return { ...cue, file };
    });
    const take = { video: path.basename(raw), labels: takes.get(page).labels, cues };
    fs.writeFileSync(path.join(dir, "take.json"), JSON.stringify(take, null, 2));
  } else {
    await video.delete();
    if (!fs.readdirSync(dir).length) fs.rmdirSync(dir);
  }
  reportMisses();
}

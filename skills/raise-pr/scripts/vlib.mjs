// Helpers for captioned PR flow videos. Run flow scripts with Node, not Bun.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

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

/** Chrome, with extra command-line switches in `args`. */
export function launch(args = []) {
  return chromium.launch({ channel: "chrome", args });
}

/** A page whose context records a video into `<outDir>/<name>/` until `finishVideo`. */
export async function recordedPage(browser, outDir, name, viewport = DESKTOP, color = TAP_COLOR) {
  const dir = path.join(outDir, name);
  fs.rmSync(dir, { recursive: true, force: true });
  const context = await browser.newContext({
    ...device(viewport),
    recordVideo: { dir, size: viewport, showActions: showActions(isPhone(viewport), color) },
  });
  await context.addInitScript(hideMarkerBackdrops);
  await context.addInitScript(ripple, dot(60, color));
  const page = await context.newPage();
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

/** Shows a caption bar at the bottom of the page. */
export async function say(page, text, ms = 2200) {
  await page
    .evaluate((t) => {
      let el = document.getElementById("__caption");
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
  await page.waitForTimeout(ms);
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

// ffmpeg from PATH, then FFMPEG_DIR, then the WinGet build.
const wingetBins = () => fs.globSync(`${process.env.LOCALAPPDATA}/Microsoft/WinGet/Packages/Gyan.FFmpeg*/ffmpeg-*/bin`);
export function ffmpegBin() {
  const bin = ["ffmpeg", ...[process.env.FFMPEG_DIR, ...wingetBins()].filter(Boolean).map((dir) => path.join(dir, "ffmpeg"))].find(
    (candidate) => spawnSync(candidate, ["-version"], { stdio: "ignore" }).status === 0,
  );
  if (!bin) throw new Error("ffmpeg not found: add it to PATH or set FFMPEG_DIR");
  return bin;
}

/** Encodes to H.264 MP4 on the GPU (NVENC), or on the CPU when NVENC fails or FFMPEG_CPU is set. Returns "gpu" or "cpu". */
export function encodeClip(src, dest) {
  const ffmpeg = ffmpegBin();
  const run = (codec) =>
    spawnSync(
      ffmpeg,
      ["-hide_banner", "-loglevel", "error", "-y", "-i", src, ...codec, "-pix_fmt", "yuv420p", "-movflags", "+faststart", dest],
      { encoding: "utf8" },
    );
  const gpu = ["-c:v", "h264_nvenc", "-preset", "p6", "-tune", "hq", "-rc", "vbr", "-cq", "28", "-b:v", "0"];
  if (!process.env.FFMPEG_CPU && run(gpu).status === 0) return "gpu";
  const cpu = run(["-c:v", "libx264", "-preset", "medium", "-crf", "24"]);
  if (cpu.status !== 0) throw new Error(`ffmpeg failed: ${cpu.stderr.slice(-400)}`);
  return "cpu";
}

/** Closes the recording and saves it as `<outDir>/<name>.mp4`. */
export async function finishVideo(page, outDir, name) {
  const video = page.video();
  await page.context().close();
  encodeClip(await video.path(), path.join(outDir, `${name}.mp4`));
  fs.rmSync(path.join(outDir, name), { recursive: true, force: true });
}

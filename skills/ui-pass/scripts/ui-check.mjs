// --base changes where shots load, not where config.signIn goes.
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { HEIGHT, TOUCH_ARGS } from "./viewports.mjs";

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const at = args.indexOf(`--${name}`);
  return at === -1 ? fallback : args[at + 1];
};
const has = (name) => args.includes(`--${name}`);
const valued = new Set(["--out", "--widths", "--scale", "--base", "--env", "--config", "--jobs"]);
const prefixes = args.filter((arg, i) => !arg.startsWith("--") && !valued.has(args[i - 1]));

const configFile = resolve(flag("config", "ui-pass.config.mjs"));
const { default: config } = await import(pathToFileURL(configFile).href);
// The skill ships no node_modules: Playwright and axe resolve from the config's folder upwards.
const require = createRequire(configFile);
const { chromium } = require("playwright");
const AxeBuilder = require("@axe-core/playwright").default;

const base = flag("base", config.base);
const out = resolve(config.shots, flag("out", "after"));
const widths = has("all-widths") ? [360, 390, 768, 1440] : flag("widths", "390,1440").split(",").map(Number);
const scale = Number(flag("scale", "1"));
const shots = !has("no-shots");
const JOBS = Math.max(1, Number(flag("jobs", "3")) || 1);

const env = flag("env");
const screens = JSON.parse(readFileSync(resolve(config.screens), "utf8"))
  .filter((s) => !s.skip && s.env === env && (prefixes.length === 0 || prefixes.some((p) => (has("exact") ? s.id === p : s.id.startsWith(p)))))
  .sort((a, b) => Number(Boolean(a.mutates)) - Number(Boolean(b.mutates)));
mkdirSync(out, { recursive: true });
// One run per set: stopping a background task on Windows leaves its Node child running.
const lock = join(out, ".lock");
const alive = (pid) => {
  try {
    return process.kill(pid, 0);
  } catch {
    return false;
  }
};
const holder = existsSync(lock) && Number(readFileSync(lock, "utf8"));
if (holder && alive(holder)) throw new Error(`Another ui-check (pid ${holder}) is writing ${out}; stop it first.`);
writeFileSync(lock, String(process.pid));
process.on("exit", () => rmSync(lock, { force: true }));
// Its own sign-ins: each page load can replace the refresh token, so sign-ins shared with another process break.
const authDir = resolve(config.shots, `.auth-${flag("out", "after")}`);
mkdirSync(authDir, { recursive: true });

const browser = await chromium.launch({ channel: "chrome" });
let touchBrowser;
const browserFor = async (touch) =>
  touch ? await (touchBrowser ??= chromium.launch({ channel: "chrome", args: TOUCH_ARGS })) : browser;
const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;

// Renewed every 30 minutes: an older sign-in can load with stale roles.
async function authState(account, failShot, worker) {
  const file = join(authDir, `${worker}-${account}.json`);
  if (existsSync(file) && Date.now() - statSync(file).mtimeMs < 30 * 60_000) return file;
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  try {
    await config.signIn(page, account);
    await context.storageState({ path: file });
  } catch (error) {
    await page.screenshot({ path: failShot, timeout: 10_000 }).catch(() => undefined);
    throw error;
  } finally {
    await context.close();
  }
  return file;
}

// Scroll-triggered reveals settle only once the page has been scrolled through.
async function settle(page, motion) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => undefined);
  if (motion) {
    await page.evaluate(async () => {
      const step = window.innerHeight * 0.8;
      for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 250));
      }
      window.scrollTo(0, 0);
    });
  }
  await page.waitForTimeout(motion ? 1500 : 500);
}

function measure(touch) {
  const vw = document.documentElement.clientWidth;
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none";
  };
  const name = (el) =>
    `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""} "${(el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 40)}"`;
  const scrollsX = (el) => {
    for (let p = el.parentElement; p; p = p.parentElement) {
      const o = getComputedStyle(p).overflowX;
      if (o === "auto" || o === "scroll" || o === "hidden" || o === "clip") return true;
    }
    return false;
  };
  const overflow = [];
  if (document.documentElement.scrollWidth > vw + 1) {
    for (const el of document.body.querySelectorAll("*")) {
      const r = el.getBoundingClientRect();
      if (visible(el) && r.right > vw + 1 && !scrollsX(el)) overflow.push(`${name(el)} right=${Math.round(r.right)}`);
      if (overflow.length >= 10) break;
    }
  }
  const small = [];
  const nearTouch = [];
  // Visually hidden native inputs (1px) are not targets.
  const targets = [
    ...document.querySelectorAll(
      "a[href], button, input:not([type=hidden]), select, textarea, [role=button], [role=menuitem], [role=tab], [role=checkbox], [role=radio], [role=switch]",
    ),
  ].filter((el) => visible(el) && el.getBoundingClientRect().width > 2);
  const rects = targets.map((el) => el.getBoundingClientRect());
  for (const [i, el] of targets.entries()) {
    if (el.tagName === "A" && getComputedStyle(el).display === "inline") continue;
    const r = rects[i];
    // An absolutely placed ::after can widen the tap area.
    const after = getComputedStyle(el, "::after");
    const grow = (side) => (after.position === "absolute" ? Math.max(0, -parseFloat(after[side]) || 0) : 0);
    const w = r.width + grow("left") + grow("right");
    const h = r.height + grow("top") + grow("bottom");
    if (Math.min(w, h) < 24) {
      // WCAG 2.5.8 spacing exception: a 24px circle on its centre touches no other target.
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const crowded = rects.some((o, j) => {
        if (j === i) return false;
        const dx = Math.max(o.left - cx, 0, cx - o.right);
        const dy = Math.max(o.top - cy, 0, cy - o.bottom);
        return Math.hypot(dx, dy) < 12;
      });
      if (crowded) small.push(`${name(el)} ${Math.round(w)}x${Math.round(h)}`);
    } else if (touch && h < 44) nearTouch.push(`${name(el)} ${Math.round(w)}x${Math.round(h)}`);
  }
  const tinyInputs = touch
    ? [...document.querySelectorAll("input:not([type=hidden]):not([type=checkbox]):not([type=radio]), select, textarea")]
        .filter((el) => visible(el) && el.getBoundingClientRect().width > 2 && parseFloat(getComputedStyle(el).fontSize) < 16)
        .map((el) => `${name(el)} ${getComputedStyle(el).fontSize}`)
    : [];
  // Control boxes for size and alignment checks; a box-shadow ring (a pixel bevel) counts towards the visible size.
  const ring = (el) => {
    const m = getComputedStyle(el).boxShadow.match(/(-?\d+)px (-?\d+)px (-?\d+)px (\d+)px( inset)?/);
    return m && !m[5] && m[1] === "0" && m[2] === "0" && m[3] === "0" ? Number(m[4]) : 0;
  };
  const controls = [
    ...document.querySelectorAll(
      "button, [data-slot=button], input:not([type=hidden]):not([type=checkbox]):not([type=radio]), select, textarea, [data-slot=combobox-chips], [role=tab]",
    ),
  ]
    .filter((el) => visible(el) && el.getBoundingClientRect().width > 2 && !el.closest("[data-slot=combobox-chips] *"))
    .slice(0, 150)
    .map((el) => {
      const r = el.getBoundingClientRect();
      const g = ring(el);
      const field = /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) || el.dataset.slot === "combobox-chips";
      return {
        n: name(el).slice(0, 50),
        k: field ? "field" : el.getAttribute("role") === "tab" ? "tab" : "button",
        x: Math.round(r.left - g),
        y: Math.round(r.top + window.scrollY - g),
        w: Math.round(r.width + 2 * g),
        h: Math.round(r.height + 2 * g),
        f: parseFloat(getComputedStyle(el).fontSize),
      };
    });
  return { pageOverflow: document.documentElement.scrollWidth - vw, overflow, small, nearTouch, tinyInputs, controls };
}

const reportFile = join(out, "report.json");
const earlier = existsSync(reportFile) ? JSON.parse(readFileSync(reportFile, "utf8")) : [];
const key = (r) => `${r.id}@${r.width}`;
const done = new Set(has("resume") ? earlier.filter((r) => !r.failed).map(key) : []);
const report = [];
const save = () => {
  const fresh = new Set(report.map(key));
  const all = [...earlier.filter((r) => !fresh.has(key(r))), ...report];
  writeFileSync(reportFile, JSON.stringify(all, null, 2));
  return all;
};
const selected = new Set();
const queue = [];
for (const screen of screens) {
  const sizes = screen.viewport
    ? [screen.viewport]
    : widths
        .filter((w) => !(screen.widths === "phone-only" && w > 767) && !(screen.widths === "laptop-only" && w < 1024))
        .map((w) => ({ width: w, height: HEIGHT[w] ?? 900 }));
  for (const size of sizes) queue.push({ screen, size });
}
async function take({ screen, size }, worker) {
  const { width } = size;
  const touch = width < 1024 || size.height < 520;
  const tag = screen.viewport ? `${width}x${size.height}` : `${width}`;
  const shot = `${screen.id}@${tag}`;
  selected.add(shot);
  if (done.has(shot)) return;
  const entry = { id: screen.id, width: tag, errors: [] };
  const failShot = join(out, `${shot}.fail.png`);
  let context;
  let page;
  let watchdog;
  const hung = new Promise((_, reject) => {
    watchdog = setTimeout(() => reject(new Error("shot took over 2 minutes")), 120_000);
  });
  try {
    await Promise.race([hung, shoot()]);
  } catch (error) {
    entry.failed = String(error).split("\n")[0].slice(0, 300);
    await page?.screenshot({ path: failShot, timeout: 10_000 }).catch(() => undefined);
  }
  clearTimeout(watchdog);
  async function shoot() {
    context = await (await browserFor(touch)).newContext({
      viewport: size,
      permissions: screen.permissions,
      deviceScaleFactor: scale,
      isMobile: touch,
      hasTouch: touch,
      reducedMotion: has("reduce") ? "reduce" : "no-preference",
      storageState: screen.account ? await authState(screen.account, failShot, worker) : undefined,
    });
    // The watchdog may have fired during sign-in; stop a shot it gave up on.
    if (entry.failed) return context.close();
    await config.prepare?.(context, screen);
    page = await context.newPage();
    page.setDefaultTimeout(15_000);
    page.on("console", (m) => m.type() === "error" && entry.errors.push(m.text().slice(0, 200)));
    page.on("pageerror", (e) => entry.errors.push(String(e).slice(0, 200)));
    await page.goto(`${base}${screen.route}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await settle(page, screen.motion);
    if (screen.account && config.signedIn && !(await config.signedIn(page, screen.account))) {
      throw new Error("loaded signed out");
    }
    // Hidden tab panels can stay mounted, so a label can match a hidden field too; steps only see visible elements.
    const visiblePage = new Proxy(page, {
      get(target, prop) {
        const value = target[prop];
        if (typeof value !== "function") return value;
        if (String(prop).startsWith("getBy")) return (...a) => value.apply(target, a).filter({ visible: true });
        return value.bind(target);
      },
    });
    if (screen.steps) await new AsyncFunction("page", "width", screen.steps)(visiblePage, width);
    await page.waitForTimeout(400);
    Object.assign(entry, await page.evaluate(measure, touch));
    const axe = await new AxeBuilder({ page }).exclude("iframe").withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).disableRules(screen.axeSkip ?? []).analyze();
    entry.axe = axe.violations
      .filter((v) => v.impact === "serious" || v.impact === "critical")
      .map((v) => `${v.id} (${v.nodes.length}): ${v.nodes[0].target.join(" ")}`);
    if (shots) {
      const png = join(out, `${shot}.png`);
      await page.screenshot({ path: png, fullPage: !screen.viewportOnly, animations: "allow" });
      // WebP stops at 16383px a side.
      await promisify(execFile)("magick", [png, "-resize", "16000x16000>", "-quality", "72", png.replace(/\.png$/, ".webp")], {
        timeout: 60_000,
      });
      if (!has("keep-png")) rmSync(png);
    }
  }
  entry.pass =
    !entry.failed && entry.pageOverflow <= 0 && entry.small?.length === 0 && entry.tinyInputs?.length === 0 && entry.axe?.length === 0;
  report.push(entry);
  save();
  console.log(`${entry.pass ? "PASS" : "FAIL"} ${shot}${entry.failed ? ` ${entry.failed}` : ""}`);
  if (screen.account) {
    const saved = join(authDir, `${worker}-${screen.account}.json`);
    if (entry.failed || screen.steps?.includes("Sign out")) rmSync(saved, { force: true });
    else await context.storageState({ path: saved });
  }
  await Promise.race([context?.close(), new Promise((r) => setTimeout(r, 15_000).unref())]);
}
const reads = queue.filter((q) => !q.screen.mutates);
await Promise.all(
  Array.from({ length: JOBS }, async (_, worker) => {
    while (reads.length) await take(reads.shift(), worker);
  }),
);
for (const q of queue.filter((q) => q.screen.mutates)) await take(q, 0);
await browser.close();
await (await touchBrowser)?.close();
// Writes the report even when nothing ran, so the path printed below exists.
const results = save().filter((r) => selected.has(key(r)));
const failed = results.filter((r) => !r.pass).length;
console.log(`${results.length - failed}/${results.length} passed. Report: ${reportFile}`);
process.exitCode = failed ? 1 : 0;

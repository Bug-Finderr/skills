// Helpers for walkthrough videos: one scene per step, a screen per person recording at once, joined side by side with
// title cards. Start from example-walkthrough.mjs.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";

import { encoder, isPhone, launch, PHONE, recordingDir } from "./vlib.mjs";
import { AUDIO, clipInfo, cue, duration, reportMisses, speechTail, VOICE, voiceMix, writeSrt } from "./voice.mjs";

const THEMES = {
  dark: {
    bg: "radial-gradient(120% 90% at 50% 40%,#16161a 0%,#0b0b0d 60%,#070708 100%)",
    text: "#f4f4f5",
    muted: "#85858b",
    say: "#c9c9ce",
    sayBold: "#ffffff",
    edge: "0 0 0 1px rgba(255,255,255,.16),0 0 0 6px rgba(255,255,255,.035),0 40px 90px -30px rgba(0,0,0,.95)",
    dim: "black@0.5",
  },
  light: {
    bg: "radial-gradient(120% 90% at 50% 40%,#f1efea 0%,#e6e3dd 70%,#dedad3 100%)",
    text: "#18181b",
    muted: "#7d7b76",
    say: "#44444a",
    sayBold: "#09090b",
    edge: "0 0 0 1px rgba(0,0,0,.14),0 0 0 6px rgba(0,0,0,.03),0 30px 70px -30px rgba(40,30,10,.45)",
    dim: "0xe6e3dd@0.55",
  },
};
const FONT = "Geist,'Segoe UI',system-ui,sans-serif";
const FONT_LINK =
  '<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&display=block" rel="stylesheet">';

// Runs inside the page: a ring with an arrow that dims the rest, and a dot on each tap. Captions sit outside the page.
function overlay() {
  const style = document.createElement("style");
  style.textContent = `
    #__ring{position:fixed;z-index:2147483645;border:3px solid #fafaf9;border-radius:8px;pointer-events:none;
      box-shadow:0 0 0 2px rgba(0,0,0,.55),0 0 0 4000px rgba(0,0,0,.4),0 0 26px 6px rgba(255,255,255,.3);
      display:none;transition:all .25s}
    #__arrow{position:fixed;z-index:2147483646;pointer-events:none;display:none;width:64px;height:64px;
      filter:drop-shadow(0 0 3px rgba(0,0,0,.75))}
    .__tap{position:fixed;width:38px;height:38px;border-radius:50%;background:rgba(255,255,255,.3);
      border:3px solid #fff;box-shadow:0 0 0 2px rgba(0,0,0,.5);z-index:2147483647;pointer-events:none;
      transition:opacity .6s,transform .6s}`;
  const ready = () => {
    document.head.append(style);
    const arrow = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    arrow.id = "__arrow";
    arrow.setAttribute("viewBox", "0 0 64 64");
    arrow.innerHTML =
      '<path d="M6 32h40M34 14l18 18-18 18" stroke="#fafaf9" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
    document.body.append(Object.assign(document.createElement("div"), { id: "__ring" }), arrow);
  };
  if (document.body) ready();
  else addEventListener("DOMContentLoaded", ready);
  window.__note = {
    ring(rect) {
      const ring = document.getElementById("__ring");
      const arrow = document.getElementById("__arrow");
      if (!rect) {
        ring.style.display = arrow.style.display = "none";
        return;
      }
      const pad = 6;
      Object.assign(ring.style, {
        display: "block",
        left: `${rect.x - pad}px`,
        top: `${rect.y - pad}px`,
        width: `${rect.width + pad * 2}px`,
        height: `${rect.height + pad * 2}px`,
      });
      // The arrow points in from whichever side has room; a full-width block keeps only its ring, or the arrow covers it.
      const fromLeft = rect.x > 80;
      Object.assign(arrow.style, {
        display: fromLeft || rect.x + rect.width + 74 < innerWidth ? "block" : "none",
        left: `${Math.max(0, Math.min(innerWidth - 64, fromLeft ? rect.x - 74 : rect.x + rect.width + 10))}px`,
        top: `${Math.max(0, Math.min(innerHeight - 64, rect.y + rect.height / 2 - 32))}px`,
        transform: fromLeft ? "none" : "scaleX(-1)",
      });
    },
  };
  addEventListener(
    "pointerdown",
    (event) => {
      const dot = Object.assign(document.createElement("div"), { className: "__tap" });
      Object.assign(dot.style, { left: `${event.clientX - 19}px`, top: `${event.clientY - 19}px` });
      document.body.append(dot);
      setTimeout(() => Object.assign(dot.style, { opacity: "0", transform: "scale(1.7)" }), 350);
      setTimeout(() => dot.remove(), 1000);
    },
    true,
  );
}

// What each screen said and did when, for `compose`: captions go under the screen, and the acting screen stays bright.
const screenOf = new WeakMap();
let log = [];
let turn = Promise.resolve();
const acted = (page, caption) => log.push({ key: screenOf.get(page), at: Date.now(), ...caption });

/** Caption a role with a numeric hold or { narration, ms, pause }. */
export async function say(page, html, timing) {
  const { voice, hold, pause } = cue(html, timing, 2600, 900, 450, 300);
  if (voice) {
    // Screens captioned together speak in turn, never over each other.
    const previous = turn;
    turn = previous.then(() => delay(voice.ms + pause));
    await previous;
  }
  acted(page, { html, ms: hold, voice });
  await page.waitForTimeout(hold);
}

/** Rings a control with an arrow, scrolled into view first. */
export async function ring(page, locator) {
  acted(page);
  await locator.scrollIntoViewIfNeeded();
  await page.waitForTimeout(250);
  await page.evaluate((rect) => window.__note.ring(rect), await locator.boundingBox());
}
export const unring = (page) => page.evaluate(() => window.__note.ring(null));

/** Rings a control, waits so a viewer finds it, then taps it. */
export async function press(page, locator, wait = 1400) {
  await ring(page, locator);
  await page.waitForTimeout(wait);
  await unring(page);
  await (isPhone(page.viewportSize()) ? locator.tap() : locator.click());
}

/**
 * Records one scene into `<outDir>/<name>/`, a screen per person recording at once. `run` gets `{ [key]: page }`; a
 * failure saves a screenshot of every screen. Returns each person's storage state as the scene left it.
 */
export async function scene(browser, outDir, name, people, run) {
  const dir = recordingDir(outDir, name);
  const pages = {};
  for (const { key, storageState, viewport = PHONE } of people) {
    const context = await browser.newContext({
      viewport,
      hasTouch: isPhone(viewport),
      isMobile: isPhone(viewport),
      storageState,
      recordVideo: { dir, size: viewport },
    });
    await context.addInitScript(overlay);
    pages[key] = await context.newPage();
    pages[key].setDefaultTimeout(25000);
    screenOf.set(pages[key], key);
  }
  log = [];
  turn = Promise.resolve();
  try {
    await run(pages);
  } catch (error) {
    for (const [key, page] of Object.entries(pages)) await page.screenshot({ path: path.join(dir, `fail-${key}.png`) });
    throw error;
  }
  const states = {};
  for (const { key } of people) states[key] = await pages[key].context().storageState();
  // Every recording stops together, so the clips share one end, which is where `compose` lines them up.
  const end = Date.now();
  await Promise.all(Object.values(pages).map((page) => page.context().close()));
  const columns = [];
  for (const { key, label, viewport = PHONE } of people) {
    const file = path.join(dir, `${key}.webm`);
    fs.renameSync(await pages[key].video().path(), file);
    columns.push({ key, label, file, phone: isPhone(viewport), ...viewport });
  }
  const before = (at) => (end - at) / 1000;
  fs.writeFileSync(
    path.join(dir, "scene.json"),
    JSON.stringify(
      {
        voice: VOICE,
        columns,
        moments: log.map(({ key, at }) => ({ key, before: before(at) })),
        captions: log
          .filter((entry) => entry.html || entry.voice)
          .map(({ key, html, at, ms, voice }, j) => {
            // The scene keeps its own copy of each line, so a later `compose` does not depend on the cache.
            const kept = voice ? path.join(dir, `voice-${j}.wav`) : undefined;
            if (kept) fs.copyFileSync(voice.file, kept);
            return { key, html, voice: kept, text: voice?.text, ms: voice?.ms, before: before(at), seconds: ms / 1000 };
          }),
      },
      null,
      2,
    ),
  );
  return states;
}

/** A browser whose camera shows `png` (a QR, say) as a still picture, so a scanner on the page reads it. */
export function cameraBrowser(png, dir) {
  const y4m = path.join(dir, `${path.basename(png, ".png")}.y4m`);
  // Scanners such as qr-scanner read only the middle two-thirds of the frame (480 px of 720), so the code stays inside it.
  // Chrome loops the file, so one second is enough.
  const vf = "scale=420:420:flags=neighbor,pad=1280:720:(ow-iw)/2:(oh-ih)/2:white,format=yuv420p";
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-loop", "1", "-i", png, "-t", "1", "-vf", vf, "-r", "15", y4m]);
  return launch([
    "--use-fake-ui-for-media-stream",
    "--use-fake-device-for-media-stream",
    `--use-file-for-fake-video-capture=${y4m}`,
  ]);
}

const GAP = 64;
const FADE = 0.3;
// Each column is at least this wide so a phone's caption gets room, and its caption block is this tall (three lines).
const CAPTION = { width: 540, height: 132, gap: 26 };
const LABEL = 44;

/** Where each screen, its label above and its caption below go in the 1080p frame: one scale for all, as large as fits. */
function layout(columns) {
  const tall = (1080 - 80 - LABEL - CAPTION.gap - CAPTION.height) / Math.max(...columns.map((c) => c.height));
  // A screen narrower than its caption takes the caption's width, so only the wider screens share the rest of the row.
  // Shrinking can make another screen narrow, so this repeats until the narrow ones stay the same.
  let k = tall;
  const tried = new Set();
  for (let narrow = -1; narrow !== columns.filter((c) => c.width * k < CAPTION.width).length; ) {
    // Four laptop screens flip between all wide and all narrow forever: no scale fits them in one row.
    if (tried.has(k)) throw new Error("These screens don't fit side by side: split the scene or show fewer laptop screens.");
    tried.add(k);
    const wide = columns.filter((c) => c.width * k >= CAPTION.width);
    narrow = columns.length - wide.length;
    const room = 1920 - 120 - (columns.length - 1) * GAP - narrow * CAPTION.width;
    k = wide.length ? Math.min(tall, room / wide.reduce((a, c) => a + c.width, 0)) : tall;
  }
  const sizes = columns.map((c) => ({ w: Math.round((c.width * k) / 2) * 2, h: Math.round((c.height * k) / 2) * 2 }));
  const widths = sizes.map((s) => Math.max(s.w, CAPTION.width));
  const top = Math.round((1080 - LABEL - Math.max(...sizes.map((s) => s.h)) - CAPTION.gap - CAPTION.height) / 2) + LABEL;
  let left = Math.round((1920 - widths.reduce((a, w) => a + w, 0) - (columns.length - 1) * GAP) / 2);
  return columns.map((c, i) => {
    const box = { ...sizes[i], col: left, colW: widths[i], x: left + Math.round((widths[i] - sizes[i].w) / 2), y: top, r: c.phone ? 30 : 16 };
    left += widths[i] + GAP;
    return box;
  });
}

/** When each screen sits dimmed: from a moment on another screen until its own next moment. */
function dimmed(columns, moments, length) {
  const times = moments.map((m) => ({ key: m.key, t: length - m.before })).sort((a, b) => a.t - b.t);
  return columns.map((column) => {
    const spans = [];
    for (const [i, { t }] of times.entries()) {
      // Moments on several screens within half a second (captions shown together) keep all of them bright.
      const together = times.filter((m) => Math.abs(m.t - t) < 0.5).map((m) => m.key);
      const next = times[i + 1]?.t ?? length;
      if (!together.includes(column.key)) {
        const last = spans.at(-1);
        if (last && Math.abs(last[1] - t) < 0.05) last[1] = next;
        else spans.push([t, next]);
      }
    }
    return spans.map(([a, b]) => [Math.max(0, a), b]).filter(([a, b]) => b - a > FADE * 2);
  });
}

/**
 * Joins the scenes into one 1080p video at `out`, in the order of `cards`, which maps "intro", each scene folder in
 * `outDir` and "end" to a title card's `[title, line]`. Omit intro/end or use null for a scene without a card.
 */
export async function compose(outDir, cards, out, { theme = "dark", codec, subtitles = false } = {}) {
  const run = (args) => execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...args], { stdio: "inherit" });
  const encode = (args, file) => run([...args, ...encoder(codec), "-r", "30", file]);
  const parts = path.join(outDir, "parts");
  const scenes = Object.keys(cards)
    .filter((name) => name !== "intro" && name !== "end")
    .map((name) => ({ name, ...JSON.parse(fs.readFileSync(path.join(outDir, name, "scene.json"), "utf8")) }));
  const t = THEMES[theme];
  // With voice on, every part gets a sound track, silent where nobody speaks, so the parts join without re-encoding.
  const voiced = Boolean(VOICE);
  const transcript = [];
  for (const s of scenes)
    if (voiced && s.voice !== VOICE) throw new Error(`Re-record scene ${s.name} with --voice ${VOICE}; it was recorded with ${s.voice ?? "no voice"}.`);
  const silence = voiced ? ["-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono"] : [];
  const sound = (map) => (voiced ? ["-map", map, ...AUDIO, "-shortest"] : []);

  // The frame, cards, captions and screen masks are drawn as web pages, so they get real type, corners and shadows.
  const browser = await launch();
  const page = await browser.newPage();
  async function still(body, file, { width = 1920, height = 1080, clear = false } = {}) {
    await page.setViewportSize({ width, height });
    await page.setContent(
      `<!doctype html><html><head>${FONT_LINK}<style>*{margin:0;box-sizing:border-box}body{width:${width}px;height:${height}px;position:relative;overflow:hidden;font-family:${FONT};background:${clear ? "transparent" : t.bg}}</style></head><body>${body}</body></html>`,
    );
    await page.evaluate(async () => {
      await document.fonts.ready;
      // A caption too long for its block steps down in size until it fits.
      const box = document.querySelector("[data-fit]");
      for (let size = 32; box && box.scrollHeight > box.clientHeight && size > 20; size -= 2) box.style.fontSize = `${size - 2}px`;
    });
    await page.screenshot({ path: file, omitBackground: clear });
    return file;
  }
  const esc = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");

  async function card(name) {
    const [title, line] = cards[name];
    const png = await still(
      `<div style="height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:22px">
        <div style="font-size:84px;font-weight:600;letter-spacing:-.03em;color:${t.text}">${esc(title)}</div>
        <div style="font-size:34px;color:${t.muted}">${esc(line)}</div></div>`,
      path.join(parts, `${name}-card.png`),
    );
    const file = path.join(parts, `${name}-card.mp4`);
    encode(["-loop", "1", "-t", "3", "-i", png, ...silence, "-vf", "fps=30,format=yuv420p", ...(voiced ? ["-map", "0:v"] : []), ...sound("1:a")], file);
    return file;
  }

  async function screens({ name, columns, moments, captions }, offset) {
    const lengths = columns.map((column) => duration(column.file));
    // Pages load before the first beat; the scene starts a moment before it, not at the first blank frame.
    const first = Math.max(...moments.map((moment) => moment.before));
    const length = Math.max(first, Math.min(...lengths, first + 1.2));
    const boxes = layout(columns);
    const frame = await still(
      boxes
        .map((b, i) => {
          const kind = columns[i].phone ? "phone" : "laptop";
          return `<div style="position:absolute;left:${b.col}px;top:${b.y - LABEL}px;width:${b.colW}px;text-align:center;font-size:19px;font-weight:500;color:${t.text}">${esc(columns[i].label)} <span style="color:${t.muted};font-weight:400">· ${kind}</span></div>
          <div style="position:absolute;left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px;border-radius:${b.r}px;box-shadow:${t.edge}"></div>`;
        })
        .join(""),
      path.join(parts, `${name}-frame.png`),
    );
    const spans = dimmed(columns, moments, length);
    const inputs = ["-loop", "1", "-t", String(length), "-i", frame];
    const filters = ["[0:v]fps=30,format=yuv420p[bg0]"];
    let input = 1;
    for (const [i, column] of columns.entries()) {
      const b = boxes[i];
      const mask = await still(`<div style="width:${b.w}px;height:${b.h}px;border-radius:${b.r}px;background:#fff"></div>`, path.join(parts, `${name}-mask${i}.png`), {
        width: b.w,
        height: b.h,
        clear: true,
      });
      inputs.push("-i", column.file, "-loop", "1", "-t", String(length), "-i", mask);
      // Align each screen to the common end. A late capture needs its first frame held until the video starts.
      const lead = lengths[i] - length;
      const align = lead < 0 ? `tpad=start_mode=clone:start_duration=${(-lead).toFixed(3)}` : `trim=start=${lead.toFixed(3)}`;
      filters.push(`[${input}:v]${align},setpts=PTS-STARTPTS,fps=30,scale=${b.w}:${b.h},format=rgba[s${i}_0]`);
      spans[i].forEach(([from, to], j) => {
        filters.push(
          `color=c=${t.dim}:s=${b.w}x${b.h}:r=30:d=${length.toFixed(2)},format=rgba,fade=t=in:st=${from.toFixed(2)}:d=${FADE}:alpha=1,fade=t=out:st=${(to - FADE).toFixed(2)}:d=${FADE}:alpha=1[d${i}_${j}]`,
          `[s${i}_${j}][d${i}_${j}]overlay=shortest=1[s${i}_${j + 1}]`,
        );
      });
      filters.push(
        `[${input + 1}:v]fps=30,format=gray[m${i}]`,
        `[s${i}_${spans[i].length}][m${i}]alphamerge[r${i}]`,
        `[bg${i}][r${i}]overlay=x=${b.x}:y=${b.y}:shortest=1[bg${i + 1}]`,
      );
      input += 2;
    }
    // Each caption rises a little and fades in under its screen, and stays until it is due to go or its screen speaks
    // again. One caption row under the tallest screen, so side-by-side captions line up.
    const captionY = boxes[0].y + Math.max(...boxes.map((box) => box.h)) + CAPTION.gap;
    let last = `bg${columns.length}`;
    const timed = captions.map((c) => ({ ...c, from: length - c.before })).sort((a, b) => a.from - b.from);
    for (const [j, c] of timed.entries()) {
      if (!c.html) continue;
      const b = boxes[columns.findIndex((column) => column.key === c.key)];
      const next = timed.find((other) => other.key === c.key && other.from > c.from)?.from ?? length;
      const to = Math.min(c.from + c.seconds + 0.6, next - 0.05);
      const png = await still(
        `<div data-fit style="width:${b.colW}px;height:${CAPTION.height}px;overflow:hidden;text-align:center;text-wrap:balance;font-size:32px;line-height:1.3;font-weight:500;color:${t.say}">${c.html.replace(/<b>/g, `<b style="color:${t.sayBold};font-weight:700">`)}</div>`,
        path.join(parts, `${name}-say${j}.png`),
        { width: b.colW, height: CAPTION.height, clear: true },
      );
      inputs.push("-loop", "1", "-t", String(length), "-i", png);
      filters.push(
        `[${input}:v]fps=30,format=rgba,fade=t=in:st=${c.from.toFixed(2)}:d=0.25:alpha=1,fade=t=out:st=${(to - 0.25).toFixed(2)}:d=0.25:alpha=1[c${j}]`,
        `[${last}][c${j}]overlay=x=${b.col}:y='${captionY}+12*max(0,1-(t-${c.from.toFixed(2)})/0.3)':eval=frame:enable='between(t,${c.from.toFixed(2)},${to.toFixed(2)})':shortest=1[o${j}]`,
      );
      last = `o${j}`;
      input += 1;
    }
    const file = path.join(parts, `${name}.mp4`);
    const spoken = timed.filter((c) => voiced && c.voice).map((c) => {
      // Older recordings spoke the label and saved only the WAV and the screen hold.
      const { text, ms } = c.ms ? c : clipInfo(c.voice, c.html);
      if (subtitles) transcript.push({ text, ms, at: offset + c.from });
      return { file: c.voice, at: c.from, ms };
    });
    const mix = spoken.length ? voiceMix(spoken, input) : null;
    if (mix) {
      const tail = speechTail(spoken, length);
      if (tail) {
        filters.push(`[${last}]${tail}[padded]`);
        last = "padded";
      }
      inputs.push(...mix.inputs);
      filters.push(mix.filter);
    } else inputs.push(...silence);
    encode([...inputs, "-filter_complex", filters.join(";"), "-map", `[${last}]`, ...sound(mix ? "[voice]" : `${input}:a`)], file);
    return file;
  }

  const list = [];
  let offset = 0;
  function append(file) {
    list.push(file);
    // FFmpeg concatenates by encoded part duration, including AAC padding.
    if (subtitles && voiced) offset += duration(file);
  }
  if (cards.intro) append(await card("intro"));
  for (const s of scenes) {
    if (cards[s.name]) append(await card(s.name));
    append(await screens(s, offset));
  }
  if (cards.end) list.push(await card("end"));
  await browser.close();
  const listFile = path.join(parts, "list.txt");
  // FFmpeg resolves paths relative to the list and requires quotes inside names to be escaped outside the string.
  fs.writeFileSync(listFile, list.map((file) => `file '${path.basename(file).replaceAll("'", "'\\''")}'`).join("\n"));
  run(["-f", "concat", "-safe", "0", "-i", listFile, "-c", "copy", "-movflags", "+faststart", out]);
  if (transcript.length) writeSrt(path.join(path.dirname(out), path.parse(out).name + ".srt"), transcript);
  reportMisses();
  return Math.round(duration(out));
}

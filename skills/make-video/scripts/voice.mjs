// Optional narration with Phonon.
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const i = process.argv.indexOf("--voice");
export const VOICE = process.argv.includes("--no-voice") ? null : i < 0 ? process.env.MAKE_VIDEO_VOICE || null : process.argv[i + 1];
const CACHE = path.join(os.homedir(), ".cache", "make-video-voice", VOICE ?? "");
if (VOICE) fs.mkdirSync(CACHE, { recursive: true });
const plain = (text) => text.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const fileOf = (text) => path.join(CACHE, `${createHash("sha1").update(plain(text)).digest("hex").slice(0, 16)}.wav`);
const args = (text, file) => ["ptts", "--lang", "en", "--quant", "q8", "--voice", VOICE, plain(text), "-o", file];
let misses = 0;
const prepared = new Map();

/** Voices `texts` ahead of recording, 6 at a time, so no caption waits on speech mid-take. */
export async function prepare(texts) {
  if (!VOICE) return;
  const lines = [...new Set(Array.from(texts).filter(Boolean).map(plain))];
  const todo = lines.filter((line) => !fs.existsSync(fileOf(line)));
  const run = (text) =>
    new Promise((done, fail) =>
      spawn("uvx", args(text, fileOf(text)), { stdio: "ignore" }).on("error", fail).on("exit", (code) => (code !== 0 ? fail(new Error(`ptts failed on: ${text}`)) : done())),
    );
  while (todo.length) await Promise.all(todo.splice(0, 6).map(run));
  // Launching ffprobe between a timed action and its narration can consume the click window.
  for (const line of lines) {
    const file = fileOf(line);
    if (!prepared.has(file)) prepared.set(file, clipInfo(file, line));
  }
}

/** The cached speech for `text` and its length in ms, or null when voice is off. A miss is voiced now and counted. */
export function speech(text) {
  if (!VOICE || !text) return null;
  const file = fileOf(text);
  if (prepared.has(file)) return { ...prepared.get(file) };
  if (!fs.existsSync(file)) {
    const r = spawnSync("uvx", args(text, file), { encoding: "utf8" });
    if (r.status !== 0) throw new Error(`ptts failed: ${r.error ?? r.stderr.slice(-400)}`);
    misses++;
  }
  return clipInfo(file, text);
}

export function duration(file) {
  const seconds = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]));
  if (!(seconds > 0)) throw new Error(`Unreadable duration for ${file}`);
  return seconds;
}

export function clipInfo(file, text) {
  const ms = Math.round(duration(file) * 1000);
  return { file, ms, text: plain(text) };
}

/** A numeric hold keeps legacy captions. A separate spoken line can outlast its label's minimum hold. */
export function cue(label, timing, minimum, gap, legacyHold = gap, legacyGap = gap) {
  const legacy = typeof timing !== "object" || timing === null;
  const { narration, ms = minimum, pause = gap } = legacy ? { ms: timing, narration: label, pause: legacyGap } : timing;
  const voice = speech(narration);
  return { voice, pause, hold: voice ? Math.max(ms, voice.ms + (legacy ? legacyHold : pause)) : ms };
}

/** Use the same offsets as the voice mix. `at` is in seconds, `ms` is the spoken duration. */
export function writeSrt(file, cues) {
  const stamp = (ms) => new Date(ms).toISOString().slice(11, 23).replace(".", ",");
  let end = 0, longest = 0, gapStart = 0;
  const blocks = cues.map(({ at, ms, text }, i) => {
    const start = Math.round(at * 1000);
    if (i && start - end > longest) {
      longest = start - end;
      gapStart = end;
    }
    end = Math.max(end, start + ms);
    return `${i + 1}\n${stamp(start)} --> ${stamp(start + ms)}\n${text}\n`;
  });
  fs.writeFileSync(file, blocks.join("\n"));
  if (longest >= 3000)
    console.info(`Check the picture at ${stamp(gapStart)}. The longest gap between subtitle cues lasts ${(longest / 1000).toFixed(1)}s.`);
}

/** ffmpeg inputs and a filter that place each `{ file, at }` (seconds) on one track, labelled `[voice]` and padded with silence, so end it with -shortest or -t; `first` is the first input index. */
export function voiceMix(cues, first) {
  const inputs = cues.flatMap((c) => ["-i", c.file]);
  const delayed = cues.map((c, k) => `[${first + k}:a]adelay=${Math.round(c.at * 1000)}:all=1[v${k}]`);
  const mix = `${cues.map((_, k) => `[v${k}]`).join("")}amix=inputs=${cues.length}:normalize=0,aresample=48000,aformat=channel_layouts=mono,apad[voice]`;
  return { inputs, filter: [...delayed, mix].join(";") };
}

// A late recording start can leave -shortest clipping the last word. Allow one capture frame for rounding.
export function speechTail(cues, seconds) {
  const tailMs = Math.max(...cues.map((c) => Math.round(c.at * 1000) + c.ms)) + 40 - Math.round(seconds * 1000);
  return tailMs > 0 ? `tpad=stop_mode=clone:stop_duration=${tailMs}ms` : null;
}

export const AUDIO = ["-c:a", "aac", "-b:a", "64k", "-ar", "48000", "-ac", "1"];

/** Warns when lines were voiced mid-take, which leaves pauses in the video. */
export function reportMisses() {
  if (misses) console.warn(`${misses} caption(s) were voiced during recording, leaving pauses; run again for a clean take (they are cached now), or call prepare() first.`);
}

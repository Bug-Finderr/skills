// Optional caption narration with Phonon.
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// The default lives in a file, not an env var: apps started before an env var was set never see it.
const SETTING = path.join(os.homedir(), ".config", "make-video", "voice");
// Only a missing file means no default; a sandbox that blocks the read must fail loudly, not record silent videos.
function saved() {
  try {
    return fs.readFileSync(SETTING, "utf8").trim() || null;
  } catch (e) {
    if (e.code === "ENOENT") return null;
    throw e;
  }
}
const i = process.argv.indexOf("--voice");
export const VOICE = process.argv.includes("--no-voice") ? null : i < 0 ? saved() : process.argv[i + 1];
const CACHE = path.join(os.homedir(), ".cache", "make-video-voice", VOICE ?? "");
if (VOICE) fs.mkdirSync(CACHE, { recursive: true });
const plain = (text) => text.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const fileOf = (text) => path.join(CACHE, `${createHash("sha1").update(plain(text)).digest("hex").slice(0, 16)}.wav`);
const args = (text, file) => ["ptts", "--lang", "en", "--quant", "q8", "--voice", VOICE, plain(text), "-o", file];
let misses = 0;

/** Voices `texts` ahead of recording, 6 at a time, so no caption waits on speech mid-take. */
export async function prepare(texts) {
  if (!VOICE) return;
  const todo = [...new Map(Array.from(texts, (text) => [fileOf(text), text])).values()].filter((text) => !fs.existsSync(fileOf(text)));
  const run = (text) =>
    new Promise((done, fail) =>
      spawn("uvx", args(text, fileOf(text)), { stdio: "ignore" }).on("exit", (code) => (code !== 0 ? fail(new Error(`ptts failed on: ${text}`)) : done())),
    );
  while (todo.length) await Promise.all(todo.splice(0, 6).map(run));
}

/** The cached speech for `text` and its length in ms, or null when voice is off. A miss is voiced now and counted. */
export function speech(text) {
  if (!VOICE) return null;
  const file = fileOf(text);
  if (!fs.existsSync(file)) {
    const r = spawnSync("uvx", args(text, file), { encoding: "utf8" });
    if (r.status !== 0) throw new Error(`ptts failed: ${r.error ?? r.stderr.slice(-400)}`);
    misses++;
  }
  const seconds = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" }).stdout;
  return { file, ms: Math.round(Number(seconds) * 1000) };
}

/** ffmpeg inputs and a filter that place each `{ file, at }` (seconds) on one track, labelled `[voice]` and padded with silence, so end it with -shortest or -t; `first` is the first input index. */
export function voiceMix(cues, first) {
  const inputs = cues.flatMap((c) => ["-i", c.file]);
  const delayed = cues.map((c, k) => `[${first + k}:a]adelay=${Math.round(c.at * 1000)}:all=1[v${k}]`);
  const mix = `${cues.map((_, k) => `[v${k}]`).join("")}amix=inputs=${cues.length}:normalize=0,aresample=48000,aformat=channel_layouts=mono,apad[voice]`;
  return { inputs, filter: [...delayed, mix].join(";") };
}

export const AUDIO = ["-c:a", "aac", "-b:a", "64k", "-ar", "48000", "-ac", "1"];

/** Warns when lines were voiced mid-take, which leaves pauses in the video. */
export function reportMisses() {
  if (misses) console.warn(`${misses} caption(s) were voiced during recording, leaving pauses; run again for a clean take (they are cached now), or call prepare() first.`);
}

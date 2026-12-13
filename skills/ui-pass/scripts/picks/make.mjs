import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { encodeClip, ffprobe } from "../ffmpeg.mjs";

const args = process.argv.slice(2);
const inline = args.includes("--inline");
const [input, outArg] = args.filter((arg) => arg !== "--inline");
const spec = resolve(input);
const out = resolve(outArg ?? dirname(spec));
mkdirSync(out, { recursive: true });
const picks = JSON.parse(readFileSync(spec, "utf8"));
const files = {};
const names = new Set();
const made = new Map();

function target(from, dir, ext) {
  let name = from.split(/[\\/]/).slice(-2).join("-").replace(/\.\w+$/, "").replace(/[^a-z0-9@-]+/gi, "-");
  while (names.has(name)) name += "-x";
  names.add(name);
  mkdirSync(join(out, dir), { recursive: true });
  const path = `${dir}/${name}${ext}`;
  files[path] = join(out, path);
  return path;
}

function still(from, phone) {
  const path = target(from, "img", ".webp");
  execFileSync("magick", [from, "-resize", phone ? "600x>" : "1200x>", "-quality", phone ? "78" : "74", files[path]]);
  return path;
}

// Chrome will not play full-range (pc) video.
function clip(from) {
  const range = execFileSync(ffprobe, ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=color_range", "-of", "csv=p=0", from], { encoding: "utf8" }).trim();
  const path = target(from, "clips", range === "pc" ? ".mp4" : extname(from));
  if (range !== "pc") copyFileSync(from, files[path]);
  else encodeClip(["-i", from, "-vf", "scale=in_range=pc:out_range=tv,format=yuv420p", "-color_range", "tv", "-an"], files[path]);
  return path;
}

// Each source is published once, to stay under a version's file cap.
function convert(m) {
  const from = resolve(dirname(spec), m.src);
  const phone = m.phone ?? /phone|390/i.test(`${m.cap} ${m.src}`);
  const video = /\.(webm|mp4)$/i.test(from);
  const key = video ? from : `${from}|${phone}`;
  if (!made.has(key)) {
    const path = video ? clip(from) : still(from, phone);
    const mime = video ? "video/" + extname(path).slice(1).toLowerCase() : "image/webp";
    made.set(key, inline ? `data:${mime};base64,${readFileSync(files[path], "base64")}` : path);
  }
  return { ...m, src: made.get(key), phone, video };
}

const page = {
  title: picks.title,
  intro: picks.intro,
  questions: (picks.questions ?? []).map((q) => ({
    ...q,
    media: (q.media ?? []).map(convert),
    opts: q.opts.map((o) => ({ ...o, media: (o.media ?? []).map(convert) })),
  })),
  checks: (picks.checks ?? []).map((q) => ({ ...q, lead: (q.lead ?? []).map(convert), pairs: (q.pairs ?? []).map(convert) })),
};

// Artifact publish caps per file, per call and per version, page included.
const list = Object.entries(files).map(([path, from]) => ({ path, from, size: statSync(from).size }));
const total = list.reduce((n, f) => n + f.size, 0);
const big = list.find((f) => f.size > 15e6);
if (!inline && (big || list.length > 510 || total > 256e6)) {
  console.error(big ? `${big.path} is over 15 MB: shorten or shrink it.` : `${list.length} files, ${(total / 1e6).toFixed(1)} MB: over one version's cap, so split the page.`);
  process.exit(1);
}
const data = `const PAGE = ${JSON.stringify(page).replace(/</g, "\\u003c")};`;
const html = readFileSync(new URL("page.html", import.meta.url), "utf8")
  .replace("<html", inline ? "<html data-inline" : "<html")
  .replace("<title></title>", () => `<title>${page.title.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</title>`)
  .replace("/*DATA*/", () => data);
if (inline && Buffer.byteLength(html) > 16e6) {
  console.error(`The inline page is ${(Buffer.byteLength(html) / 1e6).toFixed(1)} MB, over 16 MB: split the page or shorten its clips.`);
  process.exit(1);
}
writeFileSync(join(out, "index.html"), html);
if (inline) {
  console.log(join(out, "index.html"));
  process.exit(0);
}
const batches = [{}];
let bytes = 0;
for (const f of list) {
  if (Object.keys(batches.at(-1)).length === 254 || bytes + f.size > 64e6) {
    batches.push({});
    bytes = 0;
  }
  batches.at(-1)[f.path] = f.from;
  bytes += f.size;
}
batches.forEach((b, i) => writeFileSync(join(out, i ? `files-${i + 1}.json` : "files.json"), JSON.stringify(b, null, 1)));
console.log(`${list.length} files, ${(total / 1e6).toFixed(1)} MB in ${batches.length} publish${batches.length > 1 ? "es" : ""}.`);
console.log(`Publish ${join(out, "index.html")} with files.json as its files map${batches.length > 1 ? ", then each files-N.json to the same url" : ""}, and capabilities {db: {}}.`);

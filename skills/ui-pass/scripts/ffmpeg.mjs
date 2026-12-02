// ffmpeg and ffprobe found without PATH (PATH, FFMPEG_DIR, then WinGet), and review clips encoded as H.264 MP4 on NVENC.
// A failed GPU run (no driver, session busy, frame under 256 px) is redone on libx264. FFMPEG_CPU=1 forces the CPU.
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

const exe = (name) => (process.platform === "win32" ? `${name}.exe` : name);
const winget = join(process.env.LOCALAPPDATA ?? "", "Microsoft", "WinGet", "Packages");
const wingetBins = existsSync(winget)
  ? readdirSync(winget)
      .filter((p) => p.startsWith("Gyan.FFmpeg"))
      .flatMap((p) => readdirSync(join(winget, p)).filter((b) => b.startsWith("ffmpeg-")).map((b) => join(winget, p, b, "bin")))
  : [];
const dirs = ["", ...(process.env.FFMPEG_DIR ? [process.env.FFMPEG_DIR] : []), ...wingetBins];
const bin = dirs.find((d) => spawnSync(join(d, exe("ffmpeg")), ["-version"], { stdio: "ignore" }).status === 0);
if (bin === undefined) throw new Error("ffmpeg not found: add it to PATH or set FFMPEG_DIR");

export const ffmpeg = join(bin, exe("ffmpeg"));
export const ffprobe = join(bin, exe("ffprobe"));

const GPU = ["-c:v", "h264_nvenc", "-preset", "p6", "-tune", "hq", "-rc", "vbr", "-cq", "28", "-b:v", "0", "-pix_fmt", "yuv420p", "-movflags", "+faststart"];
const CPU = ["-c:v", "libx264", "-preset", "medium", "-crf", "24", "-pix_fmt", "yuv420p", "-movflags", "+faststart"];

// inputArgs are everything before the encoder (-ss, -i, -vf, -an ...). Returns "gpu" or "cpu".
export function encodeClip(inputArgs, dest) {
  const run = (codec) => spawnSync(ffmpeg, ["-v", "error", "-y", ...inputArgs, ...codec, dest], { encoding: "utf8" });
  if (!process.env.FFMPEG_CPU && run(GPU).status === 0) return "gpu";
  const r = run(CPU);
  if (r.status !== 0) throw new Error(`ffmpeg failed for ${dest}: ${r.stderr.slice(-300)}`);
  return "cpu";
}

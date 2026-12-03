import { spawnSync } from "node:child_process";

export const ffmpeg = "ffmpeg";
export const ffprobe = "ffprobe";

// SVT-AV1 prints a banner to stderr past ffmpeg -loglevel; SVT_LOG=1 keeps it to errors.
process.env.SVT_LOG ??= "1";
const AV1 = ["-c:v", "libsvtav1", "-preset", "6", "-crf", "44", "-pix_fmt", "yuv420p", "-movflags", "+faststart"];

// inputArgs are everything before the encoder (-ss, -i, -vf, -an ...).
export function encodeClip(inputArgs, dest) {
  const r = spawnSync(ffmpeg, ["-v", "error", "-y", ...inputArgs, ...AV1, dest], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`ffmpeg failed for ${dest}: ${r.stderr.slice(-300)}`);
}

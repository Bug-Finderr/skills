import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";

function git(cwd: string, args: string[], stdin?: string): string {
  const run = Bun.spawnSync(["git", ...args], { cwd, stdin: stdin === undefined ? "ignore" : Buffer.from(stdin) });
  // check-ignore exits 1 when nothing matches, which is not an error.
  if (run.exitCode !== 0 && !(args[0] === "check-ignore" && run.exitCode === 1)) {
    throw new Error(`git ${args.join(" ")} failed: ${run.stderr.toString().trim()}`);
  }
  return run.stdout.toString();
}

const here = resolve(git(process.cwd(), ["rev-parse", "--show-toplevel"]).trim());
const main = resolve(dirname(git(here, ["rev-parse", "--path-format=absolute", "--git-common-dir"]).trim()));
if (here === main) {
  console.log("This is the main checkout; run it inside a linked worktree.");
  process.exit(0);
}

// Claude reads CLAUDE.local.md from parent folders, so a worktree inside the repo already has it; Codex reads AGENTS.md only within the worktree.
const fromMain = relative(main, here);
const nested = !fromMain.startsWith("..") && !isAbsolute(fromMain);
// Only ignored paths: a tracked file is already in the worktree's branch, or deliberately absent from it.
const ignored = (paths: string) => git(main, ["check-ignore", "-z", "--stdin"], paths).split("\0").filter(Boolean);
const local = ["AGENTS.md", ...(nested ? [] : ["CLAUDE.local.md"]), ".claude/settings.local.json", ".claude/rules"];
const wanted = new Set(ignored(`${local.join("\0")}\0`));
const includeFile = join(main, ".worktreeinclude");
if (existsSync(includeFile)) {
  const matches = git(main, ["ls-files", "-z", "--others", "--ignored", "--directory", `--exclude-from=${includeFile}`]);
  for (const path of ignored(matches)) wanted.add(path.replace(/\/$/, ""));
}

const copied: string[] = [];
function copyMissing(rel: string) {
  const src = join(main, rel);
  if (statSync(src).isDirectory()) {
    for (const child of readdirSync(src)) copyMissing(join(rel, child));
    return;
  }
  const dest = join(here, rel);
  if (existsSync(dest)) return;
  mkdirSync(dirname(dest), { recursive: true });
  copyFileSync(src, dest);
  copied.push(rel.replaceAll("\\", "/"));
}
for (const rel of wanted) if (existsSync(join(main, rel))) copyMissing(rel);

console.log(copied.length ? `Copied from ${main}:\n${copied.map((p) => `  ${p}`).join("\n")}` : "Nothing to copy; every file is already here.");

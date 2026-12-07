// bun gather.ts <days> <out.jsonl>
// What the user typed to Claude Code and Codex in the last <days> days, one JSON line each,
// ordered by session then time, with the end of the agent reply that came before it.
import { Glob } from "bun";
import { existsSync } from "fs";
import { homedir } from "os";

const days = Number(Bun.argv[2]);
const out = Bun.argv[3];
const since = Date.now() - days * 864e5;
const home = homedir().replaceAll("\\", "/");
type Row = { t: string; src: string; project: string; session: string; before?: string; text: string };
const rows: Row[] = [];
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n)} [...]` : s);
const tail = (s: string, n: number) => (s.length > n ? `[...] ${s.slice(-n)}` : s);
// Text that harnesses and other agents write into the user's turn
const notTyped = /^(\/|<task-notification|<command-|<local-command|<system-reminder|<bash-|<teammate-message|<user-prompt-submit-hook|Caveat:|\[Request interrupted|This session is being continued|Base directory for this skill|Delegated task node:|You are in a side chat|Note: the T3 server restarted|\[T3 Code: the agent in|Context handoff \(|Here is a note offered by a side agent|Review this change for security|\[User attached)/;
type Block = { type: string; text?: string };
const textOf = (c: string | Block[]) =>
  typeof c === "string" ? c : c.some((b) => b.type === "tool_result") ? "" : c.filter((b) => b.type === "text").map((b) => b.text).join("\n");

const seenSessions = new Set<string>();
const projects = `${home}/.claude/projects`;
for await (const f of existsSync(projects) ? new Glob("*/*.jsonl").scan(projects) : []) {
  const path = `${projects}/${f}`;
  if ((await Bun.file(path).stat()).mtimeMs < since) continue;
  let reply = "";
  for (const line of (await Bun.file(path).text()).split("\n")) {
    if (!line.startsWith("{")) continue;
    const j = JSON.parse(line);
    if (j.isSidechain) continue;
    if (j.type === "assistant") {
      const t = textOf(j.message?.content ?? "").trim();
      if (t) reply = t;
      continue;
    }
    if (j.type !== "user" || j.isMeta || j.isCompactSummary || Date.parse(j.timestamp) < since) continue;
    if ((j.origin?.kind ?? "human") !== "human" || j.promptSource === "system" || j.entrypoint?.startsWith("sdk-")) continue;
    const text = textOf(j.message?.content ?? "").trim();
    if (!text || notTyped.test(text)) continue;
    seenSessions.add(j.sessionId);
    rows.push({ t: j.timestamp, src: `claude-${j.entrypoint ?? "cli"}`, project: j.cwd ?? "", session: j.sessionId, before: reply ? tail(reply, 400) : undefined, text: clip(text, 4000) });
    reply = "";
  }
}
// CLI prompts whose session file is gone; pasted text shows only as a placeholder here
for (const line of (await Bun.file(`${home}/.claude/history.jsonl`).text().catch(() => "")).split("\n")) {
  if (!line) continue;
  const j = JSON.parse(line);
  if (j.timestamp < since || seenSessions.has(j.sessionId) || !j.display?.trim() || notTyped.test(j.display.trim())) continue;
  rows.push({ t: new Date(j.timestamp).toISOString(), src: "claude-cli", project: j.project ?? "", session: j.sessionId ?? "", text: clip(j.display.trim(), 4000) });
}
for (const line of (await Bun.file(`${home}/.codex/history.jsonl`).text().catch(() => "")).split("\n")) {
  if (!line) continue;
  const j = JSON.parse(line);
  if (j.ts * 1000 < since || !j.text?.trim() || notTyped.test(j.text.trim())) continue;
  rows.push({ t: new Date(j.ts * 1000).toISOString(), src: "codex", project: "", session: j.session_id, text: clip(j.text.trim(), 4000) });
}

rows.sort((a, b) => a.session.localeCompare(b.session) || a.t.localeCompare(b.t));
const seen = new Set<string>();
const uniq = rows.filter((r) => {
  const k = r.t.slice(0, 19) + r.text; // resumed and forked sessions copy earlier prompts
  if (seen.has(k)) return false;
  seen.add(k);
  return true;
});
await Bun.write(out, uniq.map((r) => JSON.stringify(r)).join("\n") + "\n");
console.log(`${uniq.length} messages, ${(Bun.file(out).size / 1024) | 0} KB`);

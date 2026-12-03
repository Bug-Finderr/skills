---
name: codex-usage
description: Use when sending work to Codex, through the codex CLI or T3 Code's delegate_task - second opinions, code reviews, image generation, bulk file work, and follow-ups on a Codex session.
---

# Codex CLI usage

Use codex wherever a different model family or a separate context helps, giving it the material, not your conclusion. It generates images, and reads PDFs and office files when a document plugin is installed (`codex plugin list`). A small question takes under a minute, but a real review takes 15 to 45 minutes, so batch questions into one run.

## How

Under T3 Code, start a fresh Codex job with T3's `delegate_task` to the Codex provider instead of this CLI: it runs as its own thread with no wrapper or 10-minute cap. Everywhere else, run from bash, not `cmd /c`, and always pass the model and reasoning effort:

```bash
codex exec --skip-git-repo-check -C "/path/to/workdir" -m <model> -c model_reasoning_effort=high \
  -o answer-<sha>-<time>.md "prompt" -i screenshot.png </dev/null 2>err.log
```

- Without `</dev/null`, codex hangs on "Reading additional input from stdin...". A long prompt can come from a file instead: pass `-` as the prompt and `<prompt.md`.
- A prompt right after `-i` is read as an image: put the prompt first, or use `-i img.png -- "prompt"`.
- `-o` is written only when the run ends; read it only after codex exits.
- Give every run its own `-o` file: a reused name hands back an earlier answer when a run fails.
- A missing or empty `-o` file means codex did not finish: report "codex did not run", never "codex found nothing".
- Run codex from the main loop with the Bash tool's `run_in_background` and its `timeout` raised to the maximum (7200000; the 30-minute default kills a long review). Never wrap codex in the shell's `timeout` command. Wait for the exit notice; no sleep or polling loops.
- The stderr header carries `session id: <uuid>`; save it for follow-ups.
- A typo in reasoning effort fails only after about a minute (server 400).
- Code review, from inside the repo (review has no `-C`) and with no prompt: `codex exec review --uncommitted` (or `--base main`, or `--commit <sha>`) `-m <model> -c model_reasoning_effort=high -o review-<sha>-<time>.md </dev/null`.
- A review that needs a brief, such as PR text, is a plain `codex exec -s read-only` run whose prompt names the head commit and the diff command (`git diff main...<sha>`).
- Read-only has no network: save the PR text to a file first (`gh pr view <n> --json title,body`) and name that file in the prompt.

## Follow-ups

`codex exec resume <id> "prompt"` and `codex exec fork <id> "prompt"` take `-m`, `-c model_reasoning_effort=...` and `-o`, and need `</dev/null` too. They have no `-C` or `-s`: run them from the target directory, and set the sandbox with `-c sandbox_mode='"read-only"'`.

- `resume` adds to the same session: use it when the next round should build on what codex saw, such as re-checking fixes from its review.
- `fork` copies the session into a new one with a new id and leaves the original untouched: use it for a parallel follow-up, or a side question that should not clutter the main thread.
- Start fresh for unrelated work, or when the read must not lean on earlier rounds.
- A thread T3 Code made is only ever forked, never resumed, which would add to that thread.
- Never `--last`: it can pick another session's run.
- Both re-send the whole history, so a long session costs that many input tokens again.

## Plugins

Plugins from `~/.codex/config.toml` load headless; name a skill in the prompt to use it ("Use the $pdf skill to ..."; single-quote it in bash).

- `-c 'plugins."x@y".enabled=false'` does nothing.
- To drop one skill for one run, pass the absolute path of its SKILL.md under `~/.codex/plugins/cache`: `codex exec -c "skills.config=[{path='<absolute path>/SKILL.md',enabled=false}]" ...`
- A wrong path is ignored silently; ask codex to list its skills to check.
- Permanently: `[plugins."name@marketplace"] enabled = false` in config.toml.

## Failure modes

- With `--ignore-user-config` on Windows, shell commands came back "blocked by policy" while the run still exited 0.
- "No such host is known" from api.openai.com: retry once, then skip codex and say so.

## From Claude workflows and subagents

Workflows and subagents only write the prompt file; the main loop runs codex. Their `model` takes only Claude models, and a subagent's turn ends before a background exit notice arrives. When a workflow truly needs codex output mid-run, a Haiku wrapper labelled `gpt:...` starts codex detached with its own `-o` and err files, saves the PID, and blocks on that process with waits of 570 s, each in a tool call with `timeout: 600000`, repeated until it exits:

```powershell
$p = Start-Process codex -ArgumentList 'exec','--skip-git-repo-check','-C',"`"$dir`"",'-m','<model>','-c','model_reasoning_effort=high','-o',"`"$dir\answer.md`"",'-' `
  -RedirectStandardInput prompt.md -RedirectStandardOutput out.log -RedirectStandardError err.log -WindowStyle Hidden -PassThru
$p.Id
# next call, again until it stops throwing ProcessNotTerminated:
Wait-Process -Id <pid> -Timeout 570
```

In bash: `nohup codex exec ... -o answer.md - <prompt.md >out.log 2>err.log & echo $!`, then `timeout 570 tail --pid=<pid> -f /dev/null`, which times out the wait, never codex (exit 124 means still running; GNU `tail`, so not macOS). Start-Process joins arguments with spaces without quoting, so keep the embedded quotes around paths.

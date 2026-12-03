---
name: raise-pr
description: You MUST use this, without being asked, as soon as a task that changed a repo is finished and verified, unless the project's rules limit PRs; it replaces other branch-finishing skills. Also use when opening or updating a pull request, reviewing a branch before merge, writing PR text, handling review or bot comments, merging, or when the user asks for PR videos, walkthrough or how-to videos, before and after screenshots, screen recordings or demo clips, even if they only say "pr", "push", "open the PR", "review this", "finish", "ship", "merge", "release when done", "resolve comments" or "update the PR".
---

# Raise a PR

Project rules and recent merged PRs win where they differ from this.

## Prove
- Start from latest main and merge it again before every push, until `gh pr view --json mergeable` says MERGEABLE.
- Check new migration numbers and file names against main and open PRs.
- Test everything this change can make worse, old against new, at realistic scale.
- Judge against real data with independent references, never samples you made, and plant a change to prove each comparison can fail.
- Show a bug or hole on the base before showing it fixed, with every legitimate use still served.
- Any bug found means fixing every instance of its pattern.
- Agent-written tests stay local; their results go in the description.

## Review
- Own checks green, then a clean Opus agent and gpt-6.1-sol (codex) in parallel on the full diff and the PR text.
- Lenses: what can break in production, code nothing needs, and project and user rules.
- For UI changes the reviewers also get the before and after stills.
- Refute each finding against the code before applying; keep anything uncertain on security.
- Re-review the fix commits.
- Keep the diff small: repeated lines become one helper, no copies of what git holds, no nice-to-haves.

## Describe
For a reader new to the codebase. Title says the effect; open with what breaks without it. Then only what applies: change, how it was tested (before and after table, data source), prod safety, to make it live (steps and who; merging often changes nothing), known limits, visuals. Only facts checked this session, else "configured but untested". No em dashes, filler, Co-Authored-By or "Generated with". Update the body whenever a fix changes a fact. Self-assign.

## Visuals (user-facing changes only)
- A changed look gets before and after stills: base against branch, same data, phone and laptop width, labelled and cropped to the change. Take each with `page.screenshot` right after a named step of one flow script run on both, join each pair with `magick +append`, and never pick frames from videos by time.
- A still that shows where to tap or click marks the spot with `mark(page, locator)` from `scripts/vlib.mjs` and says so in its label; dispose the mark after the shot.
- Add a video only for a new or changed flow (steps, timing, motion).
- To attach, put `![](./file)` in the body file; `gh pr edit <n> --body-file body.md --attach file` uploads it and swaps in the link. Repeat `--attach` per file.
- Later edits start from the live body (`gh pr view <n> --json body -q .body > body.md`) and attach only new files.

Videos: `scripts/vlib.mjs` with Node; start from `scripts/example-flow.mjs`. Each pointer action shows a magenta dot and each click or tap a ripple on their own (pass another CSS colour to `recordedPage` and `mark` when the app uses magenta), and every input action, key presses included, adds 0.8 s; phone flows record at `PHONE` and use `tap()`. `finishVideo` saves `<name>.mp4`: Playwright records VP9, then ffmpeg (PATH, `FFMPEG_DIR`, then WinGet) re-encodes on the GPU with NVENC, or on the CPU with libx264 when NVENC fails or `FFMPEG_CPU=1`. Local dev, seeded accounts signed in the way the seed file or project docs say, setup outside the recording, one caption per step, 20 to 60 s, under 10 MB, check with `scripts/sheet.mjs`, undo test data, re-record when a step or layout changes but not for a copy edit. A flow that more than one person sees goes as a walkthrough instead.

## Walkthrough videos
For a flow several people share (staff and participants, a buyer and a vendor), as a PR video or a how-to for admins: `scripts/walkthrough.mjs`, starting from `scripts/example-walkthrough.mjs`.
- Before recording, list every step in real-world order and every case the code allows: each state, limit, refusal, empty list, undo and error. Take them from the source, not memory; each becomes a scene or a beat in one, and nothing the audience will meet is left out.
- One scene per step, with a screen per person recording at once (`scene`), so one person's tap visibly lands on the others' screens. Label each screen by role, never by account.
- Give each scene the storage states the one before returned: a sign-in that rotates its token signs an older state out.
- Size each screen with `viewport` (`PHONE` by default, `DESKTOP` for a laptop) so the nav and what changes are in view, and scroll to what matters.
- Pitch captions at the audience, in their words when they sent notes: one plain line per beat (`say`), naming the exact path and button in `<b>` ("<b>Staff → People</b>", "<b>Start shift</b>"), and what it changes on the other screens. Pass a longer `ms` for two lines.
- Before every tap, `press` rings the control with an arrow and waits; `ring` points at what changed on another screen.
- Caption a step before its result shows, and only once its screen has finished loading (wait for the real content, not a skeleton); scroll first, then caption, and never ring a control the caption says isn't used.
- A QR or camera step scans the real QR through `cameraBrowser`, never a typed fallback, unless the fallback is the case shown.
- `compose` joins the scenes in the order of `cards`, which titles each card. Dark is the default; the starter's `--light` flag makes the light one.
- Each scene makes its own test data in the state the one before left, with names no other scene uses, so a changed or new step re-records only its scene and `compose` rejoins it with the kept `<scene>/` folders.
- Check each scene's `parts/<scene>.mp4` with `scripts/sheet.mjs` and watch the whole video once before sending it.

## Comments until clean
Loop: list unresolved threads, sort each, batch fixes into one push, reply to and resolve every thread, wait for the re-review.
- Threads go through the `gh pr-review` extension (`gh extension install agynio/gh-pr-review`), each with `-R owner/repo`: `threads list <n> --unresolved`, `comments reply --pr <n> --thread-id <id> --body ...`, `threads resolve --pr <n> --thread-id <id>`.
- After a push that runs CI (no `[skip ci]`, and `gh pr checks <n>` lists checks), wait with one background `gh pr checks <n> --watch --fail-fast`, never a sleep-and-poll loop.

| Comment | Action |
|---|---|
| Real defect | Fix; reply with the commit and anything fixed beyond the ask |
| Wording or docs | Apply if correct |
| Asks for tests | Decline; point to the results in the description |
| Over-protective or out of scope | Decline in one line |
| Repeat of a declined point | Point to the earlier answer |

Done when every PR has zero open threads, a passing AI review on the latest head, and green CI, or green local checks stated in the PR text when the head skips CI. Merge only in Finish mode. Report the links, what each fixes, what reviews caught or were declined, diff size, anything untested, and who does what after merge.

## Finish
When the user says "review", "finish", "ship" or "release when done" on a PR, after the loop above:
1. Rules: one clean reviewer per rules file (project, global, and any backend or area rules file the project names), line by line over the diff, commit messages and PR text.
2. Cut: one agent per area in parallel drops fluff, comments the code already says and code nothing needs. Aim for a small or negative effective delta, not an extreme one, with behaviour unchanged. On "review", list the cuts in the report instead of applying them.
3. Size: `bash scripts/delta.sh <base>...HEAD` before and after the cut (it skips lockfiles, generated, snapshot and binary files); report additions, removals and net.
4. Re-review the trimmed commit with a fresh agent, then a final codex pass whose prompt says: "Report only bugs that can happen in production or that a user, or an agent acting as one, can exploit. Over-protective asks are out of scope, and so are points already declined on this PR. The project rules decide whether a PR needs an issue."
5. Merge (squash) or release only when the user says so ("review" stops at the report), then delete the branch locally and on the remote and remove its worktree and temp files.

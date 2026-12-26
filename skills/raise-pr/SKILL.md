---
name: raise-pr
description: You MUST use this, unasked, once a repo change is finished and verified, unless project rules limit PRs; it replaces other branch-finishing skills. Also use to open, update, review or merge a PR, write PR text, handle review comments or take before and after stills, even if they only say "push", "ship", "finish" or "merge".
---

# Raise a PR

Project rules and recent merged PRs win where they differ from this. In T3, use its PR, thread, check and merge tools in place of the matching `gh` commands; attachments and self-assign still go through `gh pr edit`.

## Prove
- Start from latest main and merge it again before every push, until `gh pr view --json mergeable` says MERGEABLE.
- Check new migration numbers and file names against main and open PRs.
- Test everything this change can make worse, old against new, at realistic scale.
- Judge against real data with independent references, never samples you made, and plant a change to prove each comparison can fail.
- Show a bug or hole on the base before showing it fixed, with every legitimate use still served.
- Any bug found means fixing every instance of its pattern.
- Agent-written tests stay local; their results go in the description.

## Review
- Own checks green, then in parallel: a clean Opus agent and Codex on the full diff and the PR text, and `/code-review high <base>...HEAD Also look for anything that lets someone do or reach more than their rights allow.`
- When people use what changed, both walk through it in the code instead of reading file by file: as each kind of person, every changed control and path, first in normal use, then in odd states (old browser, sideways phone, slow or lost network, another role, wrong or repeated input, keyboard only, around each deadline, a tab left open through the release).
- Lenses: what can break in production, code nothing needs, and project and user rules.
- For UI changes the reviewers also get the before and after stills.
- Refute each finding against the code before applying; keep anything uncertain on security.
- Re-review the fix commits.
- Keep the diff small: repeated lines become one helper, no copies of what git holds, no nice-to-haves.

## Describe
For a reader new to the codebase. Title says the effect; open with what breaks without it. Then only what applies: change, how it was tested (before and after table, data source), prod safety, to make it live (steps and who; merging often changes nothing), known limits, visuals. Only facts checked this session, else "configured but untested". No em dashes, filler, Co-Authored-By or "Generated with". Update the body whenever a fix changes a fact. Self-assign.

## Visuals (user-facing changes only)
- A changed look gets before and after stills: base against branch, same data, phone and laptop width, labelled and cropped to the change.
- Take each still with `page.screenshot` right after a named step of one make-video flow script run on both, never a video frame picked by time; join each pair with `magick +append` and shrink it with `oxipng -o 4 --strip safe`.
- A still that shows where to tap or click marks the spot as make-video says.
- Add a video only for a new or changed flow (steps, timing, motion), made with make-video.
- To attach, put `![](./file)` in the body file; `gh pr edit <n> --body-file body.md --attach file` uploads it and swaps in the link. Repeat `--attach` per file.
- Later edits start from the live body (`gh pr view <n> --json body -q .body > body.md`) and attach only new files.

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
When the user says "review", "finish", "ship" or "release" on a PR, after the loop above:
1. Rules: one clean reviewer per rules file (project, global, and any backend or area rules file the project names), line by line over the diff, docs and PR text.
2. Cut: one agent per area in parallel drops fluff, comments the code already says and code nothing needs. Aim for a small or negative effective delta, not an extreme one, with behaviour unchanged.
3. Size: `bash scripts/delta.sh <base>...HEAD` before and after the cut; report additions, removals and net.
4. Ask a fresh Opus agent and Codex to review the trimmed patch as in Review, for real production bugs or abuse; over-protective asks and points already declined on this PR are out of scope. Point each to the patch and project rules. Include the project’s issue policy and any points to skip from earlier reviews.
5. Merge (squash) or release only when the user says so ("review" stops at the report), then delete the branch locally and on the remote and remove its worktree and temp files.

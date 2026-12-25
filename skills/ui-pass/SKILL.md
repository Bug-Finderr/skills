---
name: ui-pass
description: You MUST use this before building or reviewing any web UI, UX, motion, art or copy, even one component, label, artifact or HTML report. Also use to run a polish or redesign pass across many screens.
---

# UI pass

Project rules, the project's component library and the user's own words win, over modern-web-guidance too. Script usage, config and traps are in `reference.md`.

- Use diagrams where they replace long text.
- Let artifact and report paragraphs and lists fill their column without a separate width cap.
- Before proposing, building or reviewing, read `taste.md`, the project's taste file and the matching sections of each `guides/*/AGENTS.md` when present.
- Before calling a change done, `ui-check.mjs` passes on every changed screen and you read its 44px warnings, console errors and 2x crops for spacing, alignment and wrapping between blocks.

## One screen or component
- A new screen, overlay or state joins the project's screen list; a change that removes or renames a feature updates its entries in the same pass.
- For a second opinion, brief a fresh agent with `review.md`. Then stop: it is not a pass.

## Setup: nothing changes yet
- Research every rule and skill that touches UI (file and line), the live UI and real-visitor vitals, outside methods with evidence they beat a plain prompt, and, where installed, one modern-web-guidance `legacy-scan` of the source for old idioms worth modernizing.
- Publish one designed page (in Codex, show it inline): polish or redesign, decisions with your recommendation each, the user's three gates (pick a direction, approve the pilot, final review), scoring, keep/edit/cut per rule, and skills on, name-only or off. Then stop.
- Apply what the user approves: UI rules in one path-scoped rules file (extend the project's own); skills that contradict the look off, style skills name-only.
- The rules file points to design guides, never summarises them: each `guides/*/AGENTS.md` here and any the project names.
- Settings, skill switches and hooks may need a reload or new session to apply: say so and stop until then.
- Finish and report the phase in hand; a later step the user mentions is not a go-ahead.

## Tooling, before any change
- Inventory every screen, overlay and state at phone and laptop width (a reader per area plus a completeness critic) into the screen list.
- Fixtures fill the local backend with every state through the app's own functions, refuse non-local targets, and rerun before every full capture.
- Capture the before set on main; watch the first 50 shots for systematic failures, fix and restart.
- A lint hook flags what the project's rules ban.
- A state file holds the checklist, decisions, known false positives and a timestamped log, so a killed step resumes from disk.

## Rounds
- Polish keeps layout, copy meaning, art and motion: one build with three switchable looks, then one built pilot on every kind of page it touches, public ones included.
- A new direction gets 10 minutes of ideas, then three options the user can really use beside today's version: one screen each, real words, on phone and laptop. Send each as it lands, and show whatever opens at 30 minutes.
- Draw first only for new art or a page with no look yet: 6 to 9 pictures from an image model, then build the two or three the user leans to. Pictures also settle colour and placement.
- Motion, sound and handling are picked live or from a short preview, never a storyboard; the picks page strips sound.
- Maps and 3D settle the camera on small one-light renders first, one render at a time.
- After a rejected round, offer 3 or 4 guesses at what was wrong to tap, then make something clearly different.
- Each design round starts from one binding brief file every agent reads: the user's words verbatim and dated, the cause of each past rejection, motifs already used, hard content rules, exact copy and worst-case test data.
- An anchor set goes beside it: shots of the project's richest screens, a line on where each one's richness comes from (illustration, type, photography, motion, density), and one finish-bar image, the best approved work so far.
- Skip the first obvious motif for the subject, or earn it with a mechanism nobody expects.
- Live options open from a private artifact page, or from localhost while the user is at the laptop. Pictures and clips go on a picks page (`scripts/picks`): each option has a visual, a one-line consequence and your pick, with its open state inside it; remove stale ones.
- Finish only what the user picked, on every instance of that element; "answered" ends a round.
- Rounds before the final pick end with the options and the one decision needed. The only check is your own look at 390 and 1440 wide, in dark mode too where there is one; gates, judging, reviews, test runs, other screens, full films and PRs run once, on the picked build.

## Judging
- Built changes are judged blind (`scripts/judge`) on main reshot beside the branch with the same data: unlabelled crops in both orders plus an identical control, and no brief, notes or taste file. Opus flags but never votes.
- A change passes when it wins both orders; revert only what lost. No 1-10 scores, and critics never score restraint up.
- Critics check motion clips only for overlap, clipping and lag; motion taste is the user's.
- At most two critic rounds per screen: keep the best, and rewrite the prompt after two failed fixes.
- Check verdicts against the user's dated quotes afterwards; a change against one waits for the user.
- Before and after on the user's pages compare against the previous round, cropped to the change.

## Taste
- During a pass `taste.md` stays read-only; a pick goes into the project's taste file only when it holds for other screens.
- At the end of a pass, list the project lessons that would hold anywhere, ask which to promote, and add the approved ones to the user's own copy of `taste.md`.
- One-screen decisions live in code and checks.

## Running long
- Items on different files code in parallel in throwaway worktrees with no dev server; one capture agent shoots them all; merge each lane when it ends and branch the next from the fresh pass branch.
- Each agent writes to its own output set; long jobs run in the background with a notification, never a polling loop.
- Independent parts fan out, inside an agent's job too, each starting as soon as its own input lands; never idle on an outside wait.
- Verification is one build and server, then each check (journeys per width, gates, colour, probes, clips) in its own process and browser at once; frame-rate runs last and alone.
- An agent likely to run past 20 minutes is split by file area up front.
- Slow checks (slowed-CPU frame rate, full journeys) and the full set run once, on the final build; a fix reruns only the checks and takes that cover it (`record.mjs --skip-done`, one moment prefix).
- Restart whatever the memory reaper kills; keep unused dev servers off.
- Unattended agents avoid commands that need approval (write to a new folder instead of deleting) and undo with `git revert`.
- The real phone is the user's own browser: ask first, check its screen, clear only localhost cookies.

## Ending
- Check every answer on every picks page against the code; later work overwrites approved picks.
- Park ideas the user liked but didn't use (stills, clips, art, code, their words, why) before deleting a round's files.
- A final cut must shrink the diff and prove nothing moved: paired reduced-motion shots of old and new code (`scripts/diff.sh`), motion recorded old against new with frames that change (`scripts/motion`), and a list of what was not recorded.

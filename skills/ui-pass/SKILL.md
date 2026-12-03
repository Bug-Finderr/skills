---
name: ui-pass
description: You MUST use this before building or reviewing any web UI, UX, motion, art or copy, even one screen, component or label; it holds the user's taste, the traps and the checks. Also use to set up or run a polish or redesign pass across many screens with the user in the loop, even if they only say "UI pass", "polish the whole UI", "design round", "make it look better" or ask how to start one.
---

# UI pass

Project rules and the user's own words win. Script usage, config and traps are in `reference.md`.

## One screen or component
- Read `taste.md`, the project's taste file and the matching sections of each guide's `AGENTS.md` in `guides/` when present (layout, states and copy in `uxpeak-design-guide`, timing, easing and motion patterns in `motion-ui-design-guide`) before building or reviewing.
- A new screen, overlay or state joins the project's screen list; a change that removes or renames a feature updates its entries in the same pass.
- Before calling it done, `ui-check.mjs` passes on every changed screen at phone and laptop width and you read 2x crops of each for spacing, alignment and wrapping between each pair of blocks; for a second opinion, brief a fresh agent with `review.md`. Then stop: it is not a pass.

## Setup: nothing changes yet
- Research every rule and skill that touches UI (file and line), the live UI and real-visitor vitals, and outside methods with evidence they beat a plain prompt.
- Publish one designed page: polish or redesign, decisions with your recommendation each, the user's three gates (pick a direction, approve the pilot, final review), scoring, keep/edit/cut per rule, and skills on, name-only or off. Then stop.
- Apply what the user approves: UI rules in one path-scoped rules file (extend the project's own); skills that contradict the look off, style skills name-only.
- Settings, skill switches and hooks may need a reload or new session to apply: say so and stop until then.
- Point to design guides, never summarise them: the `AGENTS.md` of each guide in this skill's `guides/` when present, and any the project names.
- Finish and report the phase in hand; a later step the user mentions is not a go-ahead.

## Tooling, before any change
- Inventory every screen, overlay and state at phone and laptop width (a reader per area plus a completeness critic) into the screen list.
- Fixtures fill the local backend with every state through the app's own functions, refuse non-local targets, and rerun before every full capture.
- Capture the before set on main; watch the first 50 shots for systematic failures, fix and restart.
- A lint hook flags what the project's rules ban.
- A state file holds the checklist, decisions, known false positives and a timestamped log, so a killed step resumes from disk.

## Rounds
- Polish keeps layout, copy meaning, art and motion: a direction from 3-4 static renders, then one built pilot on every kind of page it touches, public ones included.
- Design rounds draw before they build: options built in code shrink to what a quick build can render and read as plain or cheap, so an image model draws every direction and only the pick gets built.
- Each design round starts from one binding brief file every agent reads: the user's words verbatim and dated, the cause of each past rejection, motifs already used, hard content rules, exact copy and worst-case test data.
- An anchor set goes beside it: shots of the project's richest screens, a line on where each one's richness comes from (illustration, type, photography, motion, density), and one finish-bar image, the best approved work so far.
- Research saves images: 20 or more references across 8 or more kinds, mostly outside the product's category, each with the mechanic to borrow, never the look.
- Ideate about 20 directions through three lenses (a hero object, a place or scene, a playful story); each names the axis it varies and carries one hero idea as rich as the finish bar, with live content plain and readable beside it.
- Skip the first obvious motif for the subject, or earn it with a mechanism nobody expects.
- Draw 10 to 14 as phone, laptop, the watched moment and a captioned storyboard, plus one shared kit for the page around the hero, which must match the art's finish.
- Cut with a blind critic beside the anchor sheet, then an owner lens (both taste files, the user's quotes and parked words) and a phone-user and buildability lens; show the 5 to 10 you would defend, at least one bold, as one question.
- Motion reaches the user as storyboards in a direction round and as clips from the pilot on.
- Ask on a picks page (`scripts/picks`): each option has a visual, a one-line consequence and your pick, with its open state inside it; remove stale ones.
- Build only what the user picked, on every instance of that element; "answered" ends a round.
- Rounds before the final pick end with the picks page and the one decision needed, with no gates, judging, reviews or test runs; those run once, on the picked build.

## Judging
- `ui-check.mjs` passes on every changed screen; read its 44px warnings, console errors and 2x crops yourself.
- Built changes are judged blind (`scripts/judge`) on main reshot beside the branch with the same data: unlabelled crops in both orders plus an identical control, and no brief, notes or taste file. Muse Wonder first at xhigh (never max), then gpt-6.1-sol; Opus flags but never votes.
- A change passes when it wins both orders; revert only what lost. No 1-10 scores, and critics never score restraint up.
- Critics check motion clips only for overlap, clipping and lag; motion taste is the user's.
- At most two critic rounds per screen: keep the best, and rewrite the prompt after two failed fixes.
- Check verdicts against the user's dated quotes afterwards; a change against one waits for the user.
- Before and after on the user's pages compare against the previous round, cropped to the change.

## Taste
- Read `taste.md` and the project's taste file before proposing, building or reviewing.
- During a pass `taste.md` stays read-only; a pick goes into the project's taste file only when it holds for other screens.
- At the end of a pass, list the project lessons that would hold anywhere, ask which to promote, and add the approved ones to the user's own copy of `taste.md`.
- One-screen decisions live in code and checks.

## Running long
- Items on different files code in parallel in throwaway worktrees with no dev server; one capture agent shoots them all; merge each lane when it ends and branch the next from the fresh pass branch.
- Each agent writes to its own output set; long jobs run in the background with a notification, never a polling loop.
- Never idle on an outside wait while independent work exists.
- Independent parts fan out, inside an agent's job too, each starting as soon as its own input lands.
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

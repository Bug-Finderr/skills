---
name: make-video
description: Use when asked for a video of anything that shows in a browser, such as an app or site flow, a demo clip, screen recording, walkthrough, how-to or PR video, or an explainer, slides or animated chart made as a page for the video; also for a still that marks where to tap, even if they only say "record it", "make a video", "show how it works" or "demo clip".
---

# Videos

Project rules win where they differ from this.

Everything here records a page in Chrome. A video of something that isn't already a page (an explainer, slides, a chart that builds up) is first built as a local HTML page, then recorded like any other.

## One flow
`scripts/vlib.mjs` with Node; start from `scripts/example-flow.mjs`.
- It marks every pointer action and tap in magenta by itself; pass another CSS colour to `recordedPage` and `mark` when the app uses magenta.
- Every input action, key presses included, adds 0.8 s.
- Phone flows record at `PHONE` and use `tap()`.
- For our own apps, record local dev with seeded accounts, signed in the way the seed file or project docs say, and keep setup outside the recording.
- One caption per step.
- Keep a flow 20 to 60 s.
- Encode AV1 unless asked for another `--codec`.
- Keep a video for a PR under 10 MB.
- Undo test data.
- Re-record when a step or layout changes, not for a copy edit.
- A still that shows where to tap or click marks the spot with `mark(page, locator)` and says so in its label; dispose the mark after the shot.

## Walkthroughs
For a flow several people share (staff and participants, a buyer and a vendor), or a how-to: `scripts/walkthrough.mjs`, starting from `scripts/example-walkthrough.mjs`.
- Before recording, list each audience's steps in real-world order from the source, not memory, plus the refusals and errors that audience will actually hit; each becomes a scene or a beat in one.
- One video per audience, under about 4 minutes; a later audience's video covers only what it adds.
- One scene per step, with a screen per person recording at once (`scene`). Label each screen by role, never by account.
- Give each scene the storage states the one before returned: a sign-in that rotates its token signs an older state out.
- Size each screen with `viewport` (`PHONE` by default, `DESKTOP` for a laptop) so the nav and what changes are in view, and scroll to what matters.
- Pitch captions at the audience, in their words when they sent notes: one short line per beat (`say`), a longer `ms` for two lines, and no caption for what the screen already says.
- Each caption names the exact path and button in `<b>` ("<b>Staff → People</b>", "<b>Start shift</b>") and what it changes on the other screens.
- Before every tap, `press` rings the control with an arrow and waits; `ring` points at what changed on another screen.
- Caption a step before its result shows, and only once its screen shows real content, not a skeleton.
- Scroll first, then caption.
- Never ring a control the caption says isn't used.
- A QR or camera step scans the real QR through `cameraBrowser`, never a typed fallback, unless the fallback is the case shown.
- Each scene makes its own test data in the state the one before left, with names no other scene uses, so a changed or new step re-records only its scene and `compose` rejoins it with the kept ones.

## Check
Check each video, or each scene's `parts/<scene>.mp4`, with `scripts/sheet.mjs`, and watch a walkthrough once in full before sending it.

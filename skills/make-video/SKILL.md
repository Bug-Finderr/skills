---
name: make-video
description: Use for any video or screen recording (an app flow, demo, walkthrough, how-to, explainer or slides) or a still marking where to tap, even if they only say "record it" or "make a video".
---

# Videos

Project rules win where they differ from this.
- The scripts record a page in Chrome; edit or extend them freely for other needs, such as desktop apps, the terminal or audio.
- An explainer, slides or a chart is built as a local HTML page first.

## One flow
`scripts/vlib.mjs` with Node, starting from `scripts/example-flow.mjs`.
- Taps and pointer actions show in magenta; pass another colour to `recordedPage` and `mark` when the app uses magenta.
- Each input action adds 0.8 s.
- Phone flows use `PHONE` and `tap()`.
- Record our own apps on local dev with seeded accounts, with setup kept off camera.
- One caption per step, 20 to 60 s in all.
- AV1 unless asked for another `--codec`; PR videos stay under 10 MB.
- Undo test data.
- Re-record for a changed step or layout, not a copy edit.
- A still marking where to tap uses `mark(page, locator)`, says so in its label, and disposes the mark after the shot.

## Walkthroughs
For a flow several people share, or a how-to: `scripts/walkthrough.mjs`, starting from `scripts/example-walkthrough.mjs`.
- First list each audience's steps in real order from the source, plus the refusals and errors they will hit; each becomes a scene or a beat.
- One video per audience, under 4 minutes; a later one covers only what it adds.
- One scene per step, with one screen per person (`scene`), labelled by role, never by account.
- Pass each scene the storage states the one before returned: a sign-in that rotates its token signs older states out.
- Size screens with `viewport` (`PHONE` by default, `DESKTOP` for a laptop) so the nav and what changes are in view.
- Captions (`say`) are one short line per beat in the audience's words, a longer `ms` for two lines, and none for what the screen already says.
- Each caption names the exact path and button in `<b>` and what it changes on the other screens.
- `press` rings every control before tapping it; `ring` points at what changed on another screen.
- Scroll first, then caption a step before its result shows, once real content is on screen.
- Never ring a control the caption says isn't used.
- A QR or camera step scans the real QR through `cameraBrowser`, unless a typed fallback is the case shown.
- Each scene makes its own uniquely named test data in the state the one before left, so a changed step re-records only its scene and `compose` rejoins it.

## Voice (only when asked)
- Run with `--voice <Name>`: each caption is also spoken by Phonon (free, local, CPU) and stays up as long as its speech.
- The user's voices: Russell or Preston (male), Brooklyn or Marlowe (female); `uvx ptts --lang en --list-voices` lists the rest.
- Pass every caption to `prepare` from `scripts/voice.mjs` before recording; a line voiced mid-take leaves a pause, and the run says so.
- Write voiced captions to be heard: words, not symbols.

## Check
Check each video, or each `parts/<scene>.mp4`, with `scripts/sheet.mjs`, and watch a walkthrough once in full before sending it.

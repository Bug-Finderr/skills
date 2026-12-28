---
name: make-video
description: Create or revise a video, screen recording, release demo, walkthrough, how-to, explainer, slide video or still showing where to tap.
---

# Make a video

Start with what this viewer should see, understand or do. The scripts are optional. Take creative direction from the subject, even when a working template or finished recording is available.

## Shape the piece

- For an open brief, design the most revealing moment first. What might someone miss? Find a way to make that detail obvious and test the shot at viewing size before building the rest around it.
- Tell it in one pass as you would to a curious friend. Give them a reason to care before explaining controls. Carry their question across cuts until the picture answers it. Let the answer land. Save chapter breaks for a genuine change of task.
- For a release, find a plausible moment someone needs the feature. Follow their choice to a visible consequence. Skip setup unless it teaches something.
- When choosing a PR to film, look for evidence that stills miss, such as timing, a handoff between roles or state that survives a change. Skip changes a screenshot pair explains fully.
- Read the diff and frame the reviewer's main question. Follow one affected journey. Record interacting roles against the same data and preserve the timing of cause and effect. Bring small details forward as they change. Leave side features in the PR description unless they change the answer or the brief asks for full coverage.
- For instructions, show the exact control, action and result. For an explainer, let a change on screen carry the idea. For a bug report, make the reproduction easy to inspect.
- Design for the actual frame. Keep the viewer's eye on what changes, using scale, motion or contrast. If the full journey makes the subject tiny, follow it closely and keep enough context to locate it.
- For our apps use real controls and local test data. Seed the options that matter, then show the actual selection. Keep secrets and personal data off camera. Clean up test data.
- Label mockups and replays accurately. Only claim physical device testing when the capture came from that device.

## Sound and timing

- A requested voice or silence takes priority. Otherwise check `MAKE_VIDEO_VOICE` even for custom renders. Node helpers accept `--voice <Name>` or `--no-voice`. If the voice is unavailable, say so before substituting.
- Write the spoken story before assigning lines to timestamps. If it sounds like a play-by-play of obvious actions, replace those lines with what someone wants, expects or just discovered. Let concise screen copy carry the story on mute. Speech subtitles transcribe what is said.
- Record at natural speed. Time the action to the spoken thought, then leave a breath for the result. Cut words or move cues before changing speech speed. Judge a gap by what the viewer is watching. Music and effects are optional.
- Fit narration to timers and fleeting controls. With the recorders, start `say` and the matching action together when they belong together. Await both before the next line. A series of “speak, wait, click, wait” makes even a short task drag.

## Optional Node tools

- For one flow see `scripts/example-flow.mjs` and `scripts/vlib.mjs`. Phone flows use `PHONE` and `tap()`. Allow for the 0.8 s action marker. Choose a contrasting pointer colour. For a still, dispose the overlay from `mark(page, locator)` after the shot.
- For simultaneous roles see `scripts/example-walkthrough.mjs` and `scripts/walkthrough.mjs`. Check real steps and failure states in the source. Label by role, set each viewport and pass storage state forward because sign-ins can rotate tokens. Give scenes distinct test data. Use `cameraBrowser` with the real QR for a scan.
- Scroll and settle before pointing. Use `press` for the action or `ring` for its effect on another screen. Keep overlays clear of the result.
- In `compose`, omit `intro` or `end` and set a scene to `null` to skip its title card.
- Call `await prepare(spokenLines)` from `scripts/voice.mjs` before capture. Both recorders support `say(page, label, { narration, ms, pause })`. The minimum hold and pause after speech are milliseconds. Omit narration in the options for a silent label. The older `say(page, label, ms)` reads the label when voice is on.
- Pass `subtitles: true` to `finishVideo` or `compose` for an SRT. On a custom voiced timeline use `{ ...speech(line), at }` with `at` in seconds. Feed the same cues to `voiceMix(cues, first)` and `writeSrt(file, cues)`.

## Revisions and checks

- Keep editable sources private. Both recorders require a fresh folder name for each take.
- `finishVideo` with `keepSource: true` retains the captioned recording, timeline and voice clips. Walkthroughs retain per-role video and scene data.
- For a local change replace only the affected range. Copy unchanged tracks and check the joins. `compose` re-encodes scenes. For exact preservation compare decoded frames outside the edit and audio packets with their timestamps. Disclose recompression beyond the cut.
- Match the destination. For a GitHub README or PR use H.264 MP4 (`--codec h264`), AAC if voiced and under 10 MB. Verify the embed when publishing is requested. The helpers otherwise default to AV1. For custom renders take the FFmpeg arguments from `encoder()` in `scripts/vlib.mjs`, which uses the graphics card.
- Check gaps between spoken lines against the picture. `writeSrt` flags the longest gap between cues if it lasts at least three seconds. Keep pauses that let a result sink in. Trim routine waiting and typing, and let speech bridge related actions.
- Watch the crucial change muted at delivery size. Could a first-time viewer read it before it passed? Check the frames around a click so a marker never points at the control that replaces it.
- Inspect the export at viewing size, muted and with sound if present. Check the opening, transitions, holds and ending. Follow the subject through the middle of camera moves to catch accidental cropping. Listen for rushed joins, pronunciation and clipped words. Watch full walkthroughs. `node scripts/sheet.mjs <video> [stepSeconds]` only samples frames. Report any playback or listening checks you couldn't do.

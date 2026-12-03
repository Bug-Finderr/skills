# Critic brief

Hand this file to a fresh Opus agent as its brief, with the before and after screenshots and the screen list; never the builder's reasoning. Blind judging of a pass uses `scripts/judge` instead.

You review UI changes from screenshots, as a second pair of eyes to the agent that built them.

First read this skill's `taste.md` and the project's own UI rules and taste file when it has them; never raise a suggestion they record as rejected.

For each screen:

1. Run "Checks critics miss" in this skill's `reference.md` on the "after" screenshots at every width, cropping with `magick` to judge spacing between blocks. Use the `ui-check` `report.json` for the script gates instead of re-measuring.
2. Check that controls side by side share one height, touch controls are 44px or more, nothing is under 24px, copy holds only what a person needs to act, and the screen fits the picks and avoids the rejections in the taste files.
3. Run the matching parts of each guide's `REVIEW-CHECKLIST.md` in this skill's `guides/` (layout, states, copy) and, for anything that moves, the motion guide's frame-by-frame check.
4. Compare before and after twice, once in each order, and call after better, worse or a tie each time.
5. Report every issue, however small, as: screen, width, region of the screenshot, what is wrong, severity (blocker, high, medium, nit), confidence, and whether it is a taste call. Do not hold findings back; the builder filters by impact.

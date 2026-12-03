# Critic brief

Hand this file to a fresh Opus agent as its brief, with the before and after screenshots and the screen list; never the builder's reasoning.

You review UI changes from screenshots.

First read this skill's `taste.md` and the project's own UI rules and taste file when it has them; never raise a suggestion they record as rejected.

For each screen:

1. Run "Checks critics miss" in this skill's `reference.md` on the "after" screenshots at every width, cropping with `magick`. Use the `ui-check` `report.json` for the script gates instead of re-measuring.
2. Check the screen against every rule and pick in the taste files.
3. Run the matching parts of each guide's `REVIEW-CHECKLIST.md` in this skill's `guides/` (layout, states, copy) and, for anything that moves, the motion guide's frame-by-frame check.
4. Compare before and after twice, once in each order, and call after better, worse or a tie each time.
5. Report every issue, however small, as: screen, width, region of the screenshot, what is wrong, severity (blocker, high, medium, nit), confidence, and whether it is a taste call. Do not hold findings back; the builder filters by impact.

# UI pass reference

Script paths are relative to this skill's folder; run them from the project root with Node, not Bun.

## Install
- Node and Google Chrome; no Playwright browser download is needed.
- `playwright` and `@axe-core/playwright` in the folder that holds the config file or any folder above it; a git-excluded tools folder works.
- ImageMagick 7 (`magick`), ffmpeg with ffprobe and SVT-AV1 on PATH, curl, and Playwright's own encoder for motion clips (`npx playwright install ffmpeg`).
- `OPENROUTER_API_KEY` for the Muse Wonder judge, and a signed-in Codex CLI (a native binary on PATH) for the Codex judge.
- bash with `cmp` for `diff.sh` (Git Bash on Windows).

## Config
`ui-pass.config.mjs`, default export (pass another path with `--config`):
```js
export default {
  base: "http://localhost:3000",
  shots: "tools/ui-shots",            // shot sets, relative to the project root
  screens: "tools/ui-screens.json",
  async signIn(page, account) {},      // signs a fresh page in; the scripts save and renew the session
  async signedIn(page, account) {},    // optional: false fails the shot as "loaded signed out"
  async prepare(context, screen) {},   // optional: init scripts
};
```
- Screen entry: `id` (area first), `route`, `account` (omit when signed out), `widths` (`both`, `phone-only`, `laptop-only`) or `viewport {width, height}`, `steps` (body of `async (page, width) => {}`), `motion` (scroll through before the shot), `viewportOnly`, `permissions`, `env` (runs only with `--env <name>`), `mutates` (runs last), `skip` plus `needs` (the reason), `axeSkip` (axe rule ids the state breaks on purpose, such as a library hiding the page while its list is open, with the reason in `needs`).
- A `mutates` screen puts its data back in its steps or a reset script, or its next width and later runs see the change.
- Steps that sign out must contain the text `Sign out`, or ui-check reuses a dead session.
- A loading state is shot by blocking the backend's websocket in `steps`, then reloading.

## Scripts
- `scripts/ui-check.mjs [id-prefix...] [--out after] [--widths 390,1440] [--all-widths] [--reduce] [--scale 2] [--base url] [--no-shots] [--env name] [--resume] [--exact] [--keep-png] [--jobs 3]`: shots and gates per screen; `<shots>/<out>/report.json` is saved after every shot, and a failed shot leaves `<id>@<w>.fail.png`. `--resume` skips every shot that loaded, gate failures included, so retake a fixed screen by its id.
- `scripts/diff.sh <before-set-dir> <after-set-dir>`: changed pixels per shot, as a TSV in the after set.
- `scripts/pairs.mjs <before> <after> [id-prefix...]`: one before-over-after picture per screen in `<shots>/pairs/` or `<shots>/$PAIRS/`, for the user and the tracker, never critics; one per screen keeps the tracker under an artifact's file limits. It rebuilds only pictures older than their shots.
- `scripts/judge/judge.mjs <before> <after> [id-prefix...] --out <dir> [--judges muse,codex] [--prompt file] [--noise 1500]`: two images or two shot sets.
  - Sets are cut into viewport pieces and only the 6 phone and 4 wider pieces that changed most are judged; `tiles.json` lists the rest as `dropped`. Content pushed down shifts every piece below it, so crop such screens to the changed element.
  - A judge that never calls the control the same, or skips a pair or answers it with anything but one X, Y or same, makes the run unaccepted: rerun it once, then drop it for that round and say so.
  - `--judges muse` first, then `codex` only on what Muse accepted.
- `scripts/picks/make.mjs <picks.json> [outDir] [--inline]`: builds the page and its `files.json` map; build inside the project or the session scratchpad. `--inline` instead embeds the media in one `index.html`, for hosts without artifacts.
- `scripts/motion/record.mjs <set> [moment-prefix...] [--moments ui-pass.moments.mjs] [--dir shots] [--widths 390,1440] [--data] [--skip-done] [--list] [--jobs 3]`: each moment gives an MP4 clip, a strip every 100 ms and a reduced-motion end still. Widths 390 and 1440 only. `--jobs 1` when frame timing must be exact on a busy machine. `--skip-done` reruns only the takes `report.json` marks failed.
- `scripts/motion/compare.mjs [a=before] [b=after]`: stacks a's strip over b's per moment.
- Moments file: default export, an array of `{ id, widths: [390, 1440], account?, route, data?, run(page, h) }`; `run` opens `h.base + route` itself, calls `h.start()` where the clip begins, then triggers and waits with fixed waits. `data: true` moments save or pay, so they run only with `--data`.

## Picks pages
- `picks.json`: `title`, optional `intro`, `questions` (`id` of letters, digits and `_-.:@+~`, `group`, `title`, `text`, `media`, `full`, `opts` of `{label, line, media}`, `facts`, `rec`) and `checks` (`id`, `title`, `text`, `lead`, `pairs` of before and after media, `rec`). Media is `{src, cap, phone?}`; `.webm` and `.mp4` are clips.
- Before sharing, write, read back and delete a probe record. Rename an answered question's options only after saving its answer.
- Answers are one record per question id, `{choice, note}`, in collection `picks`; keep a copy on disk.
- Comment threads on the page are a second channel: reply, act, then resolve.
- In Codex, build with `--inline` and show the page with html_render's `path`, or give the user the local file where that tool is missing; it lists the picks as text for the user to paste into chat, so the probe, collection and comment lines above don't apply.
- A checks-only page is the tracker: every screen before and after.

## Drawing
- Codex draws (from Claude through the `codex-usage` skill at high effort, in Codex with its own image tool) from a rules file: no code, HTML, CSS or SVG, and every image opened and checked before it counts.
- Attach at most four small references (JPEG under about 250 KB): the site, real content samples, the finish bar and an approved layout; 8-24 MB references stalled uploads until nothing finished.
- Draw each direction's hero frame first and attach it to that direction's other frames, or the hero object changes between images.
- Draw briefs give exact layout at 390x844 and 1440x900, every visible word and the test data; check every word and redraw a failing image at most twice.
- Draw only what can ship: a few layered images moved by transform and opacity, live text and live content, never art that changes per row or needs frame-by-frame animation.
- A full-bleed scene on phones turns into a boxed window on laptop unless the brief asks for one continuous background there.
- Several directions per drawing agent and each image copied into place as soon as it exists keep a round inside agent caps and resumable.
- Cut agents look at the images before reading a direction's brief.
- Art in a project's style: Codex image generation with the project's reference sheets on a flat magenta background, then key the magenta out and ship WebP at the displayed sizes.

## Hooks, devices and copy drafts
- Codex runs the project's lint on changed lines after each edit batch instead of this hook.
- Lint hook in `.claude/settings.local.json`: `PostToolUse` on `Edit|Write|MultiEdit` runs a project script that reads `tool_input.file_path` from stdin, checks only lines added against main, and exits 2 with the report on stderr. Test it by planting a violation.
- Real Android phone: `adb reverse tcp:<port> tcp:<port>` for the dev server and backend, `adb forward tcp:9222 localabstract:chrome_devtools_remote`, then `chromium.connectOverCDP("http://127.0.0.1:9222")` or the chrome-android MCP. Chrome must be in front for screenshots; USB with Stay awake is faster than wireless.
- Copy drafts: `opencode run --archived -m openrouter/meta/muse-wonder "<brief>" </dev/null`. For related asks, prime one session with the product brief and fork it per ask with `-s <id> --fork`; blind critics always get a fresh session.

## Checks critics miss
- Read crops for: theme colours only, one accent per screen; one heading style per role; panels matching their siblings' padding and edges; even spacing between blocks; the main action visible at 390px without scrolling; no awkward wraps; shared empty, loading and error parts; nothing added or removed unless the brief lists it.
- Measure against main what models barely see: line height, radius, control sizes and colours per row, key colours, and a scroll recording of each open menu, where more than 1px of drift is jitter.
- Checks don't gate side-by-side alignment: measure each pair's visible top and bottom in one frame after entrance motion settles, counting any ring or outline drawn outside the box.

## AI tells
- UI: cream with a serif display face and a terracotta accent, italic accent words in headings, numbered 01/02/03 labels, small uppercase mono labels everywhere, pills and the same radius and shadow on every box, purple-blue gradients and glass, emoji as icons, stat tiles that aren't the point, a small heading above the real one.
- Copy: "not just X, but Y", lists of three by habit, trailing "-ing" clauses, seamless/elevate/vibrant/effortless/unlock/robust, "serves as" for "is", em dashes and colon reveals, cheering empty states.
- A project's own look is the spec; matching it is not a tell.

## Mobile ladder
- Before each review: `--all-widths`, with and without `--reduce`.
- Speed: a cold-load trace of the home page and one signed-in screen, before and after, through the Chrome DevTools MCP: `emulate` at 6x CPU with a phone viewport, then `performance_start_trace` with `ignoreCache`. Its `lighthouse_audit` covers accessibility and best practices, never speed.
- End of the pass: the real phone for keyboard, collapsing browser bars, Back on every overlay, scroll feel and a trace.
- After release: real-visitor web vitals before and after.

## Traps
- Full-page shots in Chrome drop touch emulation; `ui-check` shoots touch widths from a second, coarse-pointer Chrome.
- A page load can rotate the refresh token, so sign-ins shared between runs log each other out.
- Chrome refuses full-range clips; `make.mjs` re-encodes them to TV range.
- On Windows, stopping a background task leaves its node children running.
- A bundler may refuse a worktree's linked node_modules (Turbopack does); install for real there, and unlink links before deleting a worktree.
- Each dev server grows to about 3 GB and a typecheck takes about 2.6 GB: run only as many as free memory allows, and queue typechecks.
- A sleeping or locked laptop kills every process.
- A dev server can serve stale CSS after many edits: check a computed style before trusting a shot.
- Exit keyframes need fill-mode forwards, or a closing popup flashes back before it unmounts.
- Reduced motion is unknown during server render: neutralise motion in CSS under `prefers-reduced-motion` instead of gating classes in markup.
- A transition whose duration reads an undefined CSS variable doesn't run at all: define the token before using it.
- Tween an inner element, never one whose transform layout classes also set; animation libraries fold the two together.
- Scroll-scrubbed elements carry no CSS transition on the scrubbed properties.
- Headless Playwright without `channel: "chrome"` renders WebGL in software, so its frame rates are wrong.
- Playwright's screencast caps any recording at about 22 unique frames a second.
- Android pans the page under the keyboard unless the viewport meta sets `interactive-widget=resizes-content`; headless runs can't press Back.
- Base UI focus guards raise axe `aria-hidden-focus`; treat it as a known false positive.
- Mail designs are judged as Gmail shows them: no web fonts, images blocked, and the Gmail app's dark mode leaves a mail's colours alone, so forced-dark browser shots show problems readers don't have.

## Evidence
- Judges pass their own model family's work too often ([Pombal et al. 2026](https://arxiv.org/abs/2604.06996)); a strong reviewer from another model finds more than a second pass by the same one ([2610.01471](https://arxiv.org/abs/2610.01471)).
- Designers agree on the better screen only 62% of the time, and a personal sample predicts a person better ([DesignPref](https://arxiv.org/html/2511.20513v1)): hence a taste file.
- Naive self-refinement levels off, then degrades ([RubSE](https://arxiv.org/abs/2608.24138)).
- Compliance falls as instructions pile up ([IFScale](https://arxiv.org/abs/2507.11538)): keep rule and taste files short and move checkable rules into scripts.

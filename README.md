# skills

My agent skills for Claude Code and Codex. They encode how I work. Take them as they are or fork them.

| Skill | What it does |
|---|---|
| [`raise-pr`](skills/raise-pr/SKILL.md) | Takes a finished change from proof to merge: tests, independent AI reviews, plain-language PR text, before and after stills, and review comments worked until none are open. |
| [`make-video`](skills/make-video/SKILL.md) | Creates and revises demos, walkthroughs, explainers and screen recordings. Optional browser tools support multiple roles, separate narration and screen text, and timed subtitles. |
| [`ui-pass`](skills/ui-pass/SKILL.md) | Guides any UI work, from one screen to a full polish pass with the user in the loop: my taste, the known traps, and checks at phone and laptop width. |
| [`codex-usage`](skills/codex-usage/SKILL.md) | Drives the OpenAI Codex CLI from another agent for second opinions, reviews, image and document work, and covers its traps. |
| [`worktree-ready`](skills/worktree-ready/SKILL.md) | Gets a fresh git worktree ready to work in: ignored local files, dependencies, generated types, a free dev port and a typecheck. |
| [`roast-me`](skills/roast-me/SKILL.md) | Roasts you from everything you've typed to Claude Code and Codex, in English or the language you pass (`/roast-me malayalam`), with a 1 to 10 delusion score. Runs only when you call it. |
| [`coach-me`](skills/coach-me/SKILL.md) | Coaches how you write from your prompts and, when Slack is connected, your messages: the three habits that cost readers most, each with your own quotes and a rewrite. Pass days for the window (`/coach-me 60`), the zip from claude.ai's Settings, Privacy, Export data to include those chats, or a draft to have it coached. Runs only when you call it. |

## Install

Choose one install route per host to avoid duplicates.

### Codex from a local clone

Link the `skills/ui-pass`, `skills/raise-pr`, `skills/make-video` and `skills/worktree-ready` folders into `~/.agents/skills/`, then start a fresh session.

### Claude Code (plugin, gets updates)

```
/plugin marketplace add Bug-Finderr/skills
/plugin install bf@bug-finderr
```

Skills then show up as `/bf:<skill>`, and Claude also picks them on its own when a task matches.

**Get updates automatically.** Claude Code turns auto-update off for marketplaces outside Anthropic's own, so switch it on once:

- In a session, run `/plugin`, open **Marketplaces**, select `bug-finderr`, then **Enable auto-update**.
- Or, in `~/.claude/settings.json`, add `"autoUpdate": true` to the `bug-finderr` entry that `marketplace add` wrote under `extraKnownMarketplaces`:

  ```json
  "bug-finderr": {
    "source": { "source": "github", "repo": "Bug-Finderr/skills" },
    "autoUpdate": true
  }
  ```

After that, Claude Code checks in the background, and when something changed you'll see `Plugin updated: bf · Run /reload-plugins to apply`. Every commit to `main` counts as a new version.

To update by hand instead: `claude plugin update bf@bug-finderr`.

### Other agents (Cursor, Codex, Windsurf, and more)

```
npx skills@latest add Bug-Finderr/skills -g
```

This route has no update notices. Run `npx skills@latest update -g` now and then.

## Requirements

- `raise-pr`: the GitHub CLI (`gh`) with the [gh-pr-review](https://github.com/agynio/gh-pr-review) extension and the [Codex CLI](https://github.com/openai/codex) for the second review; for stills, make-video's requirements plus ImageMagick 7 and `oxipng`.
- `make-video`: Node, Google Chrome, `playwright-core` 1.64 or newer in bun's cache (`bun add -g playwright-core`), Playwright's ffmpeg (`npx playwright-core install ffmpeg`), ffmpeg with ffprobe, SVT-AV1 and libx264 for GitHub exports on PATH (`winget install Gyan.FFmpeg`), and uv for the optional voice.
- `codex-usage`: the Codex CLI.
- `worktree-ready`: Bun and Git.
- `ui-pass`: Node, Google Chrome, `playwright` and `@axe-core/playwright` installed in the project, ImageMagick 7, ffmpeg with ffprobe, Playwright's video encoder (`npx playwright install ffmpeg`), an OpenRouter key and the Codex CLI for the two judges, and the modern-web-guidance plugin (`/plugin marketplace add GoogleChrome/modern-web-guidance`, then `/plugin install modern-web-guidance@googlechrome`).
- `ui-pass` guides: do your own UI and UX research first (layout, states, copy, motion) and save each guide as a folder with an `AGENTS.md` in `skills/ui-pass/guides/`, which git ignores. With the plugin install, updates replace that folder, so keep guides elsewhere and name them in your project's UI rules. `taste.md` is my taste; fork the repo to keep yours.

## License

[MIT](LICENSE)

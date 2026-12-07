---
name: coach-me
description: Coaches how the user writes from what they sent to Claude Code, Codex and, when connected, Slack - the few habits that cost readers most, each shown with their own quotes and a rewrite. Pass a number of days to change the window and a claude.ai export to include those chats, or paste a draft to have it coached.
disable-model-invocation: true
argument-hint: "[days] [claude.ai export] | draft"
---

# Coach

Every point rests on a message the user really sent, quoted word for word, or on a number you counted.

## Draft

If `$ARGUMENTS` is text rather than a number or a path, it is a draft: rewrite it in the user's voice at about its length, then give one line per change saying what a reader would have tripped on. Skip the rest of this skill.

## Gather

1. The window is the number in `$ARGUMENTS` in days, or 30 when none is given.
2. Collect into one scratch file what the user typed in the window, by session and time, each with the end of the agent reply before it:
   - Claude Code: `type: "user"` lines in `~/.claude/projects/*/*.jsonl`, skipping `isMeta`, `isSidechain`, `isCompactSummary`, `sdk-*` entrypoints and lines with an `origin.kind` other than `human` (harness notices; real prompts often have none).
   - Codex: `text` in `~/.codex/history.jsonl`.
   - claude.ai, when `$ARGUMENTS` has the path to its export (Settings, Privacy, Export data): `sender: "human"` messages in the zip's `conversations.json`.
3. When Slack is connected, add the user's own messages in the window with the replies around them.
4. Split it into chunks of about 200 KB, each read in full by its own Sonnet subagent, all launched in one message. Each returns:
   - Misses: a message, then what showed it was misread (the agent did the wrong thing, the user redid or corrected it, a person asked what they meant or answered a different question), quoted with time.
   - Habits: patterns in how the user writes, each with a count and two quotes.
5. Check every quote you use with `rg -F`.

## Judge

- A habit counts only when misses trace back to it; its cost is how many.
- Judge each channel by its own norms: a short prompt the agent understood is fine, while a message to people needs the context they lack.
- A miss with a person outweighs one with an agent.
- A plain instruction the agent ignored is the agent's miss, not the user's.

## Write

Reply in chat, in plain words, with these parts in order:

1. One line on what already works, with a quote.
2. The three habits that cost the most, costliest first, each with:
   - the habit in one sentence, how often it showed up and how many misses it caused;
   - one or two quotes, each with what followed;
   - the rewrite, in the user's voice;
   - a check they can run before sending.
3. The habit to practise this week: the one whose misses cost the most.

---
name: coach-me
description: Coaches how the user writes from what they sent to Claude Code, Codex and, when connected, Slack - the few habits that cost readers most, each shown with their own quotes and a rewrite. Pass a number of days to change the window, or paste a draft to have it coached.
disable-model-invocation: true
argument-hint: "[days | draft]"
---

# Coach

Every point rests on a message the user really sent, quoted word for word, or on a number you counted with a query.

## Draft

If `$ARGUMENTS` is text rather than a number, it is a draft: rewrite it in the user's voice at about its length, adding nothing they didn't mean, then give one line per change saying what a reader would have tripped on. Skip the rest of this skill.

## Gather

1. The window is `$ARGUMENTS` days, or 30 when none is given.
2. Collect into one scratch `messages.jsonl` everything the user typed in the window, with time, project and session, ordered by session and then time, skipping slash commands:
   - Claude Code CLI: `display` in `~/.claude/history.jsonl`.
   - T3 Code, Claude desktop and other SDK apps never write that file: take `type: "user"` lines with string content from `~/.claude/projects/*/*.jsonl` whose `entrypoint` isn't `cli`, skipping `isMeta`, `isSidechain` and `isCompactSummary`.
   - Codex: `text` in `~/.codex/history.jsonl`.
   - Drop text that agents or the harness wrote (delegate briefs, side-agent notes, restart notices, automated reviews) and cut long pastes to their first 1,500 characters.
3. When a Slack tool is connected, add every message the user sent in the window (search `from:` their own user ID, every page) with the replies around it.
4. Split it into chunks of about 200 KB, each read in full by its own Sonnet subagent, all launched in one message. Each returns:
   - Misses: a message, then what showed it was misread (the agent did the wrong thing, the user redid or corrected it, a person asked what they meant or answered a different question), quoted with time.
   - Habits: patterns in how the user writes, each with a count and two quotes.
5. Check every quote you use, one message each, with `rg -F` against `messages.jsonl`.

## Judge

- A habit counts only when misses or follow-up messages trace back to it; its cost is how many.
- Judge each channel by its own norms: a short, lowercase or misspelled prompt the agent understood is fine, while a message to people needs the context they lack.
- A miss with a person outweighs one with an agent: it costs their time and goodwill, not a retry. Messages an agent sent for the user count as the user's.
- Anger at the model, repeated corrections and rules restated in many sessions are misses too: they show what the first message left out.

## Write

Reply in chat, in plain words, with these parts in order:

1. One line on what already works: a message that landed, quoted, and what showed it landed.
2. The three habits that cost the most, costliest first, each with:
   - the habit in one sentence, how often it showed up and how many misses it caused, each count with its rule in a few words (same session, within 3 minutes);
   - one or two quotes, each with what followed;
   - the rewrite, in the user's voice, at about the original length and adding nothing they didn't mean;
   - a check they can run before sending.
3. The habit to practise this week, the one whose misses cost the most, and that rerunning with the same window later shows whether these habits fell.

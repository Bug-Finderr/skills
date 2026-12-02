---
name: worktree-ready
description: Use right after a git worktree is created, by Claude Code, T3 Code or by hand, or when a worktree is missing env files, local rules, dependencies or generated types, even if the user only says "set up the worktree" or "new worktree".
---

# Get a worktree ready

A new worktree has the tracked files and nothing else: no env files, local agent rules, dependencies or generated code. Claude Code's own worktrees sit inside the repo, so parent-folder rules still load and `.worktreeinclude` copies ignored files; worktrees made elsewhere, such as T3 Code's under `~/.t3/worktrees`, get neither. A small model can run these steps.

## Steps

Run every step from the worktree's root. If the project's rules name their own worktree script or folders it links into worktrees, run that script too and never copy those folders.

1. Run `bun <this skill's folder>/scripts/worktree-include.ts`. It copies, from the main checkout, the git-ignored files matching its `.worktreeinclude` plus `.claude/settings.local.json`, `.claude/rules/` and, for a worktree outside the repo, `CLAUDE.local.md`, and never overwrites a file already here.
2. If the main checkout has ignored files a worktree needs (env files, local config the app reads) and no `.worktreeinclude`, write one at its root in gitignore syntax, leave it uncommitted for the user to decide on, and run step 1 again.
3. Never list dependency or build folders in `.worktreeinclude`.
4. Install dependencies from the lockfile, with its package manager in frozen mode (for example `bun install --frozen-lockfile`).
5. Never junction or symlink `node_modules`, a virtualenv or a build cache from the main checkout: both sides break when either changes dependencies, and deleting the worktree can delete the main checkout's copy.
6. Regenerate the code the typecheck needs, taking the steps from the project's scripts, README or CI.
7. Skip any codegen step that deploys or writes to a shared backend, and say so.
8. If the project runs a dev server, pick a port the main checkout and other worktrees are not using and set it where the project reads it, such as the worktree's own env file. Do not start the server.
9. Run the project's typecheck once. A failure in a fresh worktree usually means a missed step above, so check those before blaming the code.

Report in a few lines: files copied, install, codegen and anything skipped, port, typecheck.

## Removal

Remove a worktree with `git worktree remove <path>` from the main checkout; the copied ignored files do not block it. If Windows says the folder is in use, do not retry: name the likely holder, usually an editor window, terminal or dev server open in that folder, and let the user close it.

## T3 Code

Register `bun <absolute path to>/worktree-include.ts` as a T3 Code project script with `runOnWorktreeCreate` on, so every T3 worktree gets step 1 without an agent.

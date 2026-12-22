---
name: cda-start
description: Orient a new session from the saved state, open work and recent Git history. Use only when the user asks for it, by command or in words.
---

A quick, read-only orientation. The user's request decides what happens after it: when it names work or says to continue, orient and then carry on under that workflow's rules without asking again. An orientation alone never starts, resumes or closes anything.

1. Run `bash .codex/scripts/state.sh show`. It prints active tasks and specs from their own files, marks what is stale, and lists items from `.claudart/LATER.md` that are due.
2. Read `.claudart/CONTEXT.md`, and `.claudart/knowledge/INDEX.md` as a router only. If `AGENTS.md` does not name `.claudart/OWNER.md`, read that too and say the loader needs it.
3. Run `git log -3 --format='%h %cs %s' -- ':(top,exclude).claudart'` for the latest commits outside saved state.

Do not read task or spec bodies, knowledge maps or topics, JOURNAL, artifacts or the workflow rules yet, and run no checker.

Then tell the user, in their language and in a few lines: what is in progress, what waits on them (work awaiting their review comes first), what is due or stale, and the one step you suggest. Leave out what is empty. If nothing is open, ask what to work on.

When continuing:

- **A task:** follow Resuming in `.codex/guidelines/task-management.md`. For one awaiting review, show the result and the judgment that is left, not the file.
- **A spec:** `$cda-spec` while it is a draft or waits for approval, otherwise `$cda-spec-run`.
- **Start Here in CONTEXT:** check its hypothesis and facts against the current code and systems before acting on them.

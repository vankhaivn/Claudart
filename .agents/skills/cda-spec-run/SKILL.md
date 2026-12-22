---
name: cda-spec-run
description: Run an approved spec, with evidence for each step, until the user's final review or a real blocker. Use only when the user asks for it, by command or in words.
---

Read `.codex/guidelines/spec-workflow.md` first; it owns the run, the evidence and the review. The argument is a folder name or slug. Without one, take the only active mission that can run, and ask if there are several.

- `drafting` or `poc-review`: continue with `$cda-spec`.
- `ready`: set `running`, log `run-started` and begin.
- `running`: settle interrupted work from LEDGER, then continue.
- `blocked`: continue when the blocker cleared, or when there is a materially different path or independent work. Otherwise report what is needed.
- `awaiting-final-review`: show the demo steps and evidence, and act only on the user's answer.
- `done` or `cancelled`: say so and stop.

Run `bash .codex/scripts/state.sh index` after changing the spec's status.

---
name: cda-task
description: Create or resume a persistent task workspace in .claudart/tasks/ when work benefits from a plan that lasts; execute it too when the user has already asked to implement. Use only when the user asks for it, by command or in words.
---

Read `.codex/guidelines/task-management.md` first; it owns the format, approval, review and closing. The text after `$cda-task` is the request. If it is empty, ask what the task is.

1. **Find or create.** Reuse an active workspace that already covers the request, whatever its `agent:`; ask only when several fit. Otherwise create one with `status: planning` and run `bash .codex/scripts/state.sh index`. An explicit request for a plan is honored even for small work.
2. **Plan.** Read `.claudart/CONTEXT.md`, the knowledge and documents the subject needs, and the affected code, read-only. Write the plan, set `reviewer:` with its reason in the Decision Log, and read the file once as the session that will execute it.
3. **Present** the plan briefly in the conversation. If the user has already asked for the work, continue into `in-progress`; if they asked only for a plan, end with one approval question.
4. **Execute and finish** as the rule says.

---
name: cda-checkpoint
description: Save the state of the work so a later session can continue, also from the middle of an investigation. Checks open work against reality, writes lessons and facts to their owners, rewrites CONTEXT and commits. Use only when the user asks for it, by command or in words.
---

Leave the project so that a session with none of this conversation can continue. Everything goes to the file that owns it; `CONTEXT.md` gets only what has no other home.

The state belongs to the project, not to this session. Keep another session's unresolved work unless evidence or the user resolves it; that this conversation never mentioned it proves nothing. Read a shared file again just before writing it, and merge if it changed.

## 1. Collect

Read `.claudart/CONTEXT.md`, the tasks and specs this session touched, and `git log -10 --oneline`. If this session's context was compacted, first follow `.codex/references/transcript-recovery.md`: the conversation in view no longer holds what the user said and what was found before it.

List, from the user's own messages and your work:

- everything left waiting on someone: commands handed to the user, decisions put to them and not answered, items a compaction summary calls pending or optional, and anything left running or lying outside the repository;
- every correction, preference and approval the user stated;
- what was found out, decided, tried without success or solved.

## 2. Check the Work Against Reality

For each task or spec this session touched, compare its Current State with the code, Git and who is really being waited for. Correct what is stale and add what is missing, including decisions and Memory Hints that so far exist only in the conversation. Do not change a status, a reviewer, an acceptance box or a ROADMAP tick here: those move when the work does. Close a task that is already `done` or `cancelled` as `.codex/guidelines/task-management.md` says; for a spec, the closing steps in `.codex/guidelines/spec-workflow.md`.

## 3. Write Lessons Down

Write these yourself, without asking first, and report each one so the user can reject it:

- **A correction or preference** goes where `ai-behavior.md` sends it: the rule that owns the area, or `.claudart/OWNER.md`. An approval for one occasion stays with its work.
- **A way of working** becomes a rule only when the mistake really happened and the better way was verified. Sharpen the sentence that already covers it instead of adding one, state it once in plain words, and add nothing a capable model would do anyway. When a script, test or hook could catch the mistake, propose that instead. A new rule file needs `paths: [...]`, `description`, `when_to_use` and `tags: [...]` frontmatter, with narrow paths, and a route in `AGENTS.md`.
- **A fact, trap or solved problem** goes through step 4.

If a remark may cover only the case at hand, ask now whether it should stand, as a choice where the runtime can show one. Without an answer it covers that case only; do not carry the question in `CONTEXT.md`.

## 4. Give Every Fact a Verdict

List the facts a later session will need that live only in this session's work, task records, spec notes marked `→ knowledge` or a compaction summary: how to reach a system, which branch deploys, where an environment moved, how something works, a failure and its cause, an option the user rejected. Make the list before deciding there is nothing. When it is not empty, read `.codex/guidelines/knowledge-management.md`, and its maintenance reference before writing, then judge each fact: written to its owner, kept as a candidate with the reason, or rejected with the reason. Run `bash .codex/scripts/knowledge-check.sh` after the last change.

## 5. Rewrite CONTEXT.md

Overwrite it with what is true now, in at most 8 KB. One short sentence for each bullet; evidence, IDs, timestamps, test totals and quoted chat stay with their work. Leave out empty sections:

```markdown
<!-- .claudart/CONTEXT.md — current state of work, rewritten by checkpoint. At most 8 KB. -->

## Start Here

<Where the next session begins: the exact next step. For work in the middle of an investigation also the working hypothesis, what was ruled out and why, and the user's limits in their own words. When a task or spec holds this, only point to it.>

## In Progress

- Task `<slug>` (.claudart/tasks/<workspace-id>/TASK.md)
- <short label, for work without a task>: <intent>; files: <path:line>; next: <one step>

## Waiting

- <who or what, for which item>

## Recent Decisions

- <decision and reason that no rule, task or document holds yet>
```

- A task or spec pointer carries an item only when that file states it. Every waiting item from step 1 ends here, in its task or spec, or is dropped because it was resolved or the user said so.
- State outside the repository, such as a deployment or data, carries the date it was seen.
- If the draft is over the limit, move detail to the task, spec, knowledge or document that owns it. Do not drop unresolved work, or a limit the user set, to fit.
- Something to pick up at a later date goes to `.claudart/LATER.md`, one line each: `- YYYY-MM-DD | <what> | <task, spec or link>`. Session start shows a line once its date has come. Remove a line when it is taken up.

## 6. Journal and Friction

`.claudart/JOURNAL.md` is append-only, one short line for each entry: `YYYY-MM-DD | decision|friction | <summary>`. Record a decision made outside any task or spec. Tasks, specs and Git keep the rest.

Look back for work that cost far more than what it served: a procedure or access path an earlier session also had to work out, a chain of manual steps the user drove message by message, or a long job they had to ask about. Append at most two `friction` lines, the costliest first, with the work and its cost, and search earlier `friction` lines for the same work. When it recurred or was clearly costly, propose the smallest change that would remove it, after checking that no existing tool, guide or rule already does. Word it for someone who did not follow the session: what happened, what it cost, what would change. Build nothing: the user decides.

## 7. Finish

Run `bash .codex/scripts/state.sh index`; it rebuilds both indexes and prints what is stale or inconsistent. Commit what this session and this checkpoint own under `.codex/guidelines/git-workflow.md`, leaving out spec work when its `commits:` is `user`.

Then report in plain words, without file inventories:

- where the next session starts and what waits on the user;
- each lesson written and where, and any remark that covers only this case because they did not answer;
- the facts written, kept as candidates or rejected, with the reason;
- the friction proposal, if any, and stale work that needs their decision;
- one line suggesting `$cda-tidy` when `docs/product.md` still holds finished work or has grown past about 8 KB;
- the commit, or `CHECKPOINT NOT PERSISTED IN GIT` and why;
- after a compaction, how many summaries and user messages were read, from the counts the recovery gave, whether they were extracted by hand, or that none could be read and earlier corrections may be missing.

---
name: cda-checkpoint
description: Bulk-maintain shared project state, task/spec indexes, JOURNAL history, and eligible durable project knowledge at a session boundary. Use only when the user asks for it, by command or in words.
---

# Codex Checkpoint

Write a session checkpoint: a declarative snapshot of what is true now, not a log of what happened. Update `.claudart/CONTEXT.md`, sync the task and spec indexes, and append meaningful retired items to `.claudart/JOURNAL.md`.

## Rules

1. `.claudart/CONTEXT.md` is overwritten, not appended. Remove anything that is no longer true.
2. `.claudart/CONTEXT.md` has a hard ceiling of 150 lines, target under 100. Over the ceiling, ask the user to trim manually or run `$cda-tidy`. Each bullet is one short sentence. Evidence, run or job IDs, timestamps, test totals and quoted chat stay in the task, commit or JOURNAL; CONTEXT links to them.
3. `.claudart/JOURNAL.md` is append-only: never edit or delete prior entries, and write each new entry as a single line. Never add it as auto-loaded context in `AGENTS.md` or `.codex/guidelines/`. If such wiring already exists, remove it and warn the user.
4. CONTEXT never absorbs a task body. `## In Progress` points to the focused task or spec by slug and path, so `$cda-start` sees task and non-task work in one place.
5. Shared state belongs to the project, not this session. Preserve another session's unresolved work, blockers and next actions unless current evidence or the user resolves them. Absence from this conversation is not completion. Re-read CONTEXT and any index immediately before writing; if the file changed since inspection, reconcile the delta before replacing it. Serialize shared writes; this workflow is not a concurrent merge service.

## Procedure

### Step 1: Read Prior State

- Read `.claudart/CONTEXT.md`; treat a missing file as empty.
- Read the last ~30 lines of `.claudart/JOURNAL.md` to avoid duplicate entries.
- Skim the recent conversation and `git log -10 --oneline` for what changed since the last checkpoint.
- When this session's context has been compacted, the conversation in view is a summary that loses what the user said. If the runtime keeps a readable transcript of the whole session, extract the user's own messages from it with a bounded command, each with its time and the number of tool calls that followed it; never read the whole file. The bound is on which records the command reads, not on the user's text: keep every message whole, leaving out only pasted blocks, and include the ones a transcript stores apart from ordinary messages, such as answers given through question prompts, messages with an attachment and messages sent while the agent was working. When no transcript can be read, say so in the report.
- When it was compacted more than once, the summary in view has replaced the earlier ones, and what they recorded can be missing from it. If that transcript keeps the earlier compaction summaries, read every one with a bounded command, and take what the session found out, decided and left open from all of them. A summary points to a fact; confirm it in the task records, the repository or the transcript before relying on it.

### Step 2: Triage Every CONTEXT Item

For each item currently in `.claudart/CONTEXT.md`, decide one of using current evidence; retain unresolved work outside this session:

| Status                                                                                                                | Action                                                                                                                                                                                                                                                                |
| --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Still true right now                                                                                                  | Keep it, refreshing wording if needed. Preserve any existing `<!-- since: YYYY-MM-DD -->` comment.                                                                                                                                                                    |
| Done / resolved / merged                                                                                              | Drop it from CONTEXT. Candidate for JOURNAL if it was a real decision, completion, or pivot. Pure tactical noise is dropped silently.                                                                                                                                 |
| Superseded by newer state                                                                                             | Drop the old item and write the new current state.                                                                                                                                                                                                                    |
| A standing owner preference or approval about working with the owner, stated or confirmed by the owner                | Record it in `.claudart/OWNER.md` under `.codex/guidelines/ai-behavior.md` if it is missing, then drop it from CONTEXT; an owner correction about work an existing guideline owns is written to that guideline the same way; a one-time approval stays with its work. |
| Any other broad recurring behavior for a code area, workflow, or other area a guideline owns, relevant to future work | Propose moving it into `.codex/guidelines/` via `$cda-learn`; keep it under Recent Decisions until a guideline holds it or the user declines, then drop it from CONTEXT.                                                                                              |
| Descriptive, durable-beyond-current-work, current, and evidenced project fact (scope may be narrow)                   | Flag for Step 6c, then drop it from CONTEXT after its owner or knowledge route is updated and the relevant validation passes.                                                                                                                                         |
| WIP, proposed future state, task/acceptance state, or an uncertain/conflicting observation                            | Keep it in the task/spec/CONTEXT candidate surface; never promote it as an active fact.                                                                                                                                                                               |

### Step 3: Add New State from This Session

Add to `.claudart/CONTEXT.md` only what is true now:

- Work in progress, with `file:line` where useful. Tracked work gets the task or spec pointer from the Step 4 skeleton.
- Each active change the user requested without a `$cda-task` gets a `(no task)` micro-handoff from the Step 4 skeleton, because CONTEXT is its only home. Keep it only while the work is live; when it ships or is abandoned, drop it in this checkpoint and journal it if it was a real decision or completion.
- Decisions just made that are not yet codified in guidelines.
- Durable subagent outcomes that still matter, such as a validated finding, an unresolved worker or reviewer blocker, or a changed ownership boundary. Never store subagent ids, nicknames, or thread state.
- Open questions and blockers still unresolved.
- The single most useful thing the next session should do first.

Then account for everything this session left waiting on someone: each pending item a compaction summary lists, in the one in view or an earlier one, including ones it calls optional; each command handed to the user to run; each decision put to the user and not yet answered; and anything left outside the repository, such as files on another host or a running process. Every one ends in CONTEXT, in the Current State of the task or the NOTES of the spec that owns it, in a JOURNAL line when it was resolved, or is dropped because the user said so. A task or spec pointer in CONTEXT carries an item only when that file states it.

List each correction, standing preference and approval the user stated since the last checkpoint, from the user's own messages (the Step 1 extract after a compaction), and note where each is recorded. A standing one about working with the owner belongs in `.claudart/OWNER.md`, not CONTEXT; route it, and every other new item, as the Step 2 table routes existing ones.

Task references, decisions, and blockers are one short sentence each. Append `<!-- since: YYYY-MM-DD -->` with today's date to every new bullet, and keep the original date on a kept bullet; `$cda-doctor` uses it to flag old decisions. Codex is not documented to strip HTML comments, so keep these comments short.

### Step 4: Build the New CONTEXT

Use this skeleton and omit any section that has nothing to say:

```markdown
<!-- .claudart/CONTEXT.md - current state of work. Updated by checkpoint. Declarative, not a log. -->

## In Progress

<!-- planned work → one-line pointer; TASK.md routes the task details -->

- Working task `<slug>` (see .claudart/tasks/<task-id>/TASK.md) <!-- since: YYYY-MM-DD -->
<!-- mission work → one-line pointer; the spec folder holds the depth -->

- Running spec `<slug>` (see .claudart/specs/YYYY-MM-DD-<slug>/SPEC.md) <!-- since: YYYY-MM-DD -->
<!-- un-planned work → CONTEXT is the only handoff, so each live thread gets a micro-handoff -->
- <short label> (no task) <!-- since: YYYY-MM-DD -->
  - Intent: <the requested outcome in one sentence; quote only a short constraint whose exact wording matters>
  - Files: path/to/file.ext:LINE — why it matters
  - Next: <one concrete step>

## Open Questions / Blockers

- [Unresolved things blocking progress] <!-- since: YYYY-MM-DD -->

## Recent Decisions (not yet promoted to guidelines)

- [Decision and its reason in one sentence; promote when it stabilizes — behavior → .codex/guidelines/ via $cda-learn, eligible descriptive fact → its owner under the knowledge guideline] <!-- since: YYYY-MM-DD -->

## Next Session Should Start By

- [One concrete action, e.g. "run pytest tests/auth/" or "ask user about caching strategy"] <!-- since: YYYY-MM-DD -->
```

A micro-handoff lists at most three files. Count lines; if the draft exceeds 150, stop and report to the user without writing the file.

### Step 5: Append to JOURNAL

For every item dropped in Step 2 because it was done, decided, pivoted, or resolved, append one line. Work that started and finished since the last checkpoint never was a CONTEXT item: find it in the Decision Log and Surprises entries this session's tasks gained since then, and journal each real completion, decision or pivot the same way:

```text
YYYY-MM-DD | <type> | <one short summary, optional commit ref>
```

Use exactly one type:

- `decision`: an architectural or non-obvious choice was settled.
- `completed`: a chunk of work finished.
- `pivot`: direction changed and the old approach was abandoned.
- `blocker-resolved`: an external blocker cleared.
- `cancelled`: a task was abandoned (used by the Step 6b archive flow; Outcomes in the task file explain why).
- `friction`: work stayed achievable but cost far more than the change it served (written by Step 5b).

Example: `2026-04-28 | decision | Use JWT with refresh tokens in httpOnly cookie, not localStorage`

If `.claudart/JOURNAL.md` does not exist, create it with the canonical header before appending. If there is nothing meaningful to journal, skip this step; never write empty entries.

### Step 5b: Surface Workflow Friction

Look back over this session for work that cost far more than the change it served: a procedure, access path or lookup that an earlier session also had to work out, a chain of manual steps the user drove one message at a time, or a long job the user had to ask about. Append at most two `friction` lines, each naming the work and its cost in tool calls, minutes or user messages. After a compaction, take the cost from the Step 1 extract, not from memory. Search the journal's earlier `friction` lines for the same work with one bounded search. When it recurred, or one occurrence was clearly costly, propose in the report the smallest project change that would remove it: a script or command, a project skill, or a project guideline. Build nothing here; the user decides whether the proposal becomes a task. Skip this step when nothing qualifies.

### Step 6: Overwrite CONTEXT

Write the new `.claudart/CONTEXT.md` from Step 4.

### Step 6b: Sync .claudart/tasks/index.md

This step is independent of CONTEXT.md. Skip it if `.claudart/tasks/` does not exist.

1. List `.claudart/tasks/*/TASK.md` from valid top-level workspace ids only, excluding `done/` itself and symlinked workspaces or `TASK.md` files. Read only frontmatter (`status`, `slug`, `created`, `updated`, `reviewer`). Never recursively enumerate task bodies or parse attachments as tasks.
2. List `.claudart/tasks/done/*/TASK.md` at that exact depth. Read the same metadata. Flag an archived nonterminal task or a validly named workspace missing `TASK.md`; do not move, repair, or infer status automatically.
3. Archive each top-level task whose status is `done` or `cancelled` with the Shared archive flow in `.codex/guidelines/task-management.md`, under these conditions:
   - Require a valid `reviewer: user | agent` before archiving; report incomplete metadata without inventing acceptance ownership.
   - Confirm `Outcomes & Retrospective` is filled in `TASK.md`. If empty, report it; do not invent the outcome.
   - The flow's knowledge step lists its candidates from `TASK.md` only and hands them to Step 6c, which judges them with the rest. Do not bulk-read supporting files or promote task/WIP/proposal state.
   - Append the flow's JOURNAL line only if the recent journal tail does not already contain it, with type `cancelled` for a cancellation.
   - Never archive `awaiting-review` tasks; that state requires `reviewer: user`. Report inconsistent reviewer/status metadata without requesting a completion signal. Checkpoint never changes task status, reviewer, or acceptance boxes.
4. Rewrite `.claudart/tasks/index.md` per the `index.md` Format in `.codex/guidelines/task-management.md`, including its 100-line ceiling and trim ladder. Report any still-unarchived terminal workspace rather than linking it to a nonexistent archive. Missing `artifacts/` is normal; checkpoint never creates supporting files.
5. Flag stalled tasks using the Staleness Thresholds in `.codex/guidelines/task-management.md`; surface the needed user decision rather than cancelling or reopening work automatically.

### Step 6b2: Sync .claudart/specs/INDEX.md

Skip this step if `.claudart/specs/` does not exist.

1. Ensure `.claudart/specs/done/` exists.
2. List `.claudart/specs/*/SPEC.md` from top-level dated folders only (exclude `INDEX.md` and the `done/` subfolder). For each, read frontmatter only (`slug`, `status`, `created`, `updated`).
3. Scan `NOTES.md` of each Active spec, and of each terminal spec before archiving it, for `→ graduate:` flags: evaluate `knowledge/` flags in Step 6c and surface `$cda-learn` flags as proposals in the report. Clear only flags successfully routed or deliberately reclassified; keep unresolved candidates flagged in NOTES.
4. For each top-level spec whose `status` is `done` or `cancelled`:
   - Move the entire folder to `.claudart/specs/done/<folder-id>/`, preserving the dated folder name. Repair knowledge `sources` that point into the moved folder as the closure in `.codex/guidelines/spec-workflow.md` defines.
   - Append the completion or cancellation line to `.claudart/JOURNAL.md` only if the recent journal tail does not already contain it.
   - Never archive `awaiting-final-review` specs; they wait for the user's final confirmation and stay in the Active list.
5. List `.claudart/specs/done/*/SPEC.md` frontmatter. Flag any archived spec that is not `done` or `cancelled`; do not move it automatically.
6. Rewrite `INDEX.md` per the format in `.codex/guidelines/spec-workflow.md`.
7. Flag stalled specs per the Staleness Thresholds in `.codex/guidelines/task-management.md`, mapped as `running` ↔ `in-progress`, `poc-review`/`awaiting-final-review` ↔ `awaiting-review`, `drafting` ↔ `planning`. Measure execution activity from the latest ROADMAP/LEDGER activity under the spec guideline, not the SPEC contract date. Report missing activity evidence without inventing an update.
8. Never tick ROADMAP boxes, write LEDGER entries, or change a spec `status`; those transitions belong to `$cda-spec`, `$cda-spec-run`, and the user.

### Step 6c: Route Durable Facts to Their Owners

List the candidates from this session, task closeout and spec NOTES, including any that a compaction summary names, in the one in view or an earlier one. Candidates include facts a later session will need that so far live only in this session's task records, such as how to reach a system, which branch deploys, where an environment moved, how something works that an investigation had to establish, a failure already seen and its cause, or an option the user rejected. After a compaction, also go through the errors and problem-solving sections of every compaction summary the transcript keeps: an item a task record, spec or document already holds needs nothing more, and each other item is a candidate with a verdict like any other. Skip this step only when the list is empty, and do not run the checker when no knowledge changed. Otherwise read `.codex/guidelines/knowledge-management.md` in full before judging any candidate against its capture gates, and give each one a verdict for the report: written to its owner, kept as a candidate with the reason, or rejected with the gate it failed. Checkpoint is bulk maintenance, not the only knowledge write gate; a natural-language knowledge update mid-session follows that guideline directly.

For each eligible claim, patch the owner under `.codex/references/knowledge-maintenance.md` and update its reachable route in the same change. Checkpoint does not take over project-document maintenance or require a docs audit. Never write secrets. Run `bash .codex/scripts/knowledge-check.sh --root .` after the final knowledge mutation and repair in-scope mechanical failures; report any remaining findings and do not claim the update healthy. These writes are autonomous; the Git diff is the review surface.

### Step 6d: Persist Through the Shared Git Workflow

A checkpoint is durable in Git only when its in-scope delta is committed. For Git persistence, read `.codex/guidelines/git-workflow.md`; that shared contract owns higher-scope/runtime, repository, user, staging, identity, and remote/history rules.

The checkpoint-owned delta is verified in-scope session work that is still uncommitted plus the CONTEXT, JOURNAL, index, archive, owner-profile and knowledge maintenance this checkpoint produced. When the shared Git workflow authorizes a local commit, stage only the owned paths or hunks and commit that delta with the repository's message convention; do nothing when it is already persisted. A spec with `commits: user` stays no-auto-commit for its spec-owned changes; checkpoint does not bypass that choice. If policy blocks the commit, staging cannot be isolated safely, or the commit fails, leave the worktree intact and report `CHECKPOINT NOT PERSISTED IN GIT: commit required` plus the reason. Never describe an uncommitted checkpoint as durable.

### Step 7: Report

Output a 7-line summary:

1. Lines in new `.claudart/CONTEXT.md`.
2. Items kept, dropped, and added; open items from this session: carried=<n>, resolved=<n>, dropped by the user=<n>.
3. JOURNAL entries appended, or `none`.
4. Tasks synced: active=<n>, archived this run=<n>, stalled=<n>; specs synced: active=<n>, archived this run=<n>, stalled=<n>.
5. Knowledge entries written/updated (list slugs, or `none`), the verdict on every other candidate, checker result, each owner correction or preference found and where it is recorded (or `none`), and anything proposed for `$cda-learn` and still waiting on the user.
6. Friction: the Step 5b proposal and the cost behind it, or `none`.
7. Git persistence: the new commit SHA and summary when committed, otherwise `CHECKPOINT NOT PERSISTED IN GIT: commit required` plus the reason. Do not diagnose unrelated uncommitted work in this summary.

After a compaction, add one line on what this checkpoint could see: how many times the session compacted, which compaction summaries it read, and how many of the user's inputs the Step 1 extract read in each channel. With no readable transcript, say that corrections and earlier findings may be missing.

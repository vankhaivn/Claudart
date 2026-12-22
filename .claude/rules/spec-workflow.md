---
paths: [".claude/skills/cda-spec*/SKILL.md"]
description: Mission specs with one standing approval, evidence-backed progress, a circuit breaker and a final review by the user.
when_to_use: When the user invokes `/cda-spec` or `/cda-spec-run`, when a folder under `.claudart/specs/` is open or referenced, or when resuming a mission that spans many sessions.
tags: [specs, autonomy, cross-session, missions]
---

# Spec Workflow

A spec is a mission the user approves once and the agent then runs, over as many sessions as it takes, until the user's final review. Use a task for work whose decisions fit one plan. A running spec replaces the task layer for its scope: never create tasks for it.

## Files

```text
.claudart/specs/
├── INDEX.md                  # Generated from SPEC.md
├── done/                     # Finished and cancelled missions
└── YYYY-MM-DD-<slug>/
    ├── SPEC.md               # Approved intent and status
    ├── ROADMAP.md            # Current state of the work
    ├── LEDGER.md             # Append-only evidence
    ├── NOTES.md              # Open reasoning and pitfalls
    └── artifacts/            # Only what the mission needs
```

Each fact has one of these owners. Add no other tracker, checklist, cache, attempt counter or approval round, and keep only a one-line pointer in `CONTEXT.md`. Either runtime resumes the same folder with the same scope, approval and gates. Supporting files follow the Supporting Files section of `task-management.md`.

## SPEC.md

```markdown
---
slug: <2-5 kebab-case words>
status: drafting # drafting | poc-review | ready | running | blocked | awaiting-final-review | done | cancelled
created: YYYY-MM-DD
updated: YYYY-MM-DD
agent: claude # claude | codex | both
commits: per-task # per-task | per-phase | user
---

# <Mission Title>

## Mission

<2-3 self-contained sentences in document language: the end state, who uses it and through what, and what stays unchanged. State the confirmed intent; do not quote the interview.>

## Acceptance Scenarios

- S1 — <starting state; literal action> → <observable result>

## Must-NOT-Have

<Rejected or deferred scope, and limits that hold for the whole mission.>

## POC Artifacts

- `artifacts/<file>` — <what the user approved in it>
```

- Set `updated:` whenever the status or the approved content changes.
- An executor without the interview must be able to observe each scenario. Trace the first use from the smallest supported starting state, through the real entry point, to the first useful result. Every fixture it needs has a supported way to create it or is named as an external prerequisite.
- A budget names the scarce resource it meters, such as requests, spend or a downtime window, and what consumes it, never a count of attempts.
- Every automatic stop or blocking check says what it protects. A red line, such as the stability of a shared system, stops the work. A check that judges only the quality of a measurement flags the result instead. Keep design parameters, such as a workload's shape, apart from red lines.

## ROADMAP.md

```markdown
# ROADMAP — <Mission Title>

## Phase 1 — <name>

Goal: <observable milestone>

- [ ] P1.1 <action and boundary> (contracts: S1; verify: <observable>)
- [ ] P1.2 <action> (depends: P1.1; contracts: S2; verify: <observable>)

**Phase validation:** <the smallest set of checks that proves the scenarios due here>

## Open Gaps

- None.
<!-- One line each: <S# or gate>: <gap>; owner: <task>; next: <action> -->
```

- Task states: `[ ]` pending, `[x]` done with evidence in LEDGER, `[x] ~~text~~ — superseded by <task or short reason>`, and `[ ] text — ⚠ blocked: <condition>; unlock: <what is needed>`.
- `depends:` carries every ordering constraint, including two tasks that write the same files. Split a task whose parts wait on different dependencies.
- `verify:` names the behavior and the check that proves it, not a new test to write.
- When acceptance depends on a real environment or a metered budget, rehearsal is its own task on the actual target. It consumes none of that budget and crosses every boundary the budgeted work will cross: startup, connectivity, persistence at the largest planned size and real latency, monitors, and rollback or restore of a no-op change. The budgeted work depends on it.
- Order release work as verification, rehearsal, separately authorized release, then checks after release. A software gate never requires live evidence that does not exist yet, and a release never waits for a gate that includes checks after it.
- The executor may add missing work inside the scope and supersede dead work, and logs either. A fix and its verification stay in the task they belong to.

## LEDGER.md

```markdown
### YYYY-MM-DD — <event> <task or scope>

- Evidence: <check or observation → result; scenarios>
- Decision: <only when something changed, and why>
```

Events are `run-started`, `task-started`, `task-completed`, `validation-failed`, `phase-validated`, `task-blocked`, `replanned`, `delegated`, `scope-change`, `circuit-breaker` and `final-gate`. Append entries and never rewrite them. An entry is its header and at most three short lines on what was done and observed, not on what was not done.

Append `task-started` or `delegated` before acting. One without a matching result marks interrupted work: find out from evidence what happened before repeating anything.

NOTES holds hypotheses, traps and pointers no other file owns. Remove what is resolved, and mark a fact worth keeping after the mission `→ knowledge`.

## Approval and Authority

- The user approves SPEC and ROADMAP once. That approval replaces task, phase and delegation approval inside the mission. Approval alone leaves the spec `ready`; an instruction to execute, given with it or later, starts the run without another question and holds until withdrawn.
- Approval never widens the scope or any existing authority. A material change of scope needs an amendment and a new approval. No setting here grants push, history rewriting, deployment or production access.
- `commits: per-task` makes a local commit for each verified task, `per-phase` for each validated phase, and `user` disables automatic commits. All of them follow `git-workflow.md`. When a policy blocks a commit, keep the worktree, report it and continue the authorized work unless that is unsafe.

## The Run

1. **Load.** Read SPEC's mission, limits and scenario list, the ROADMAP states and gaps, and unresolved LEDGER entries, then the parts the selected task touches. Read more, up to whole files, when a reference is broken, the scope is unclear, the state does not add up or a write was interrupted. Uninterrupted work and compaction need no full reread.
2. **Select** a pending task whose dependencies are done. Weigh the other ready tasks and this task's read-heavy steps against the delegation criteria in `ai-behavior.md`, and delegate what qualifies under `agent-delegation.md`.
3. **Implement and verify.** Before an expensive batch, match the scenarios due with concrete checks, fixtures and prerequisites; a test's name or count does not show what it covers. Run the smallest set without repeats: a composite check covers its parts only when they really run and their failures come through.
4. **Record** the evidence, then tick the task and clear only the gaps it closes. Commit as `commits:` says.
5. **At a phase boundary,** run the checks still missing, not the ones that already hold. You may offer a fresh session, but keep working: a decline or no answer means continue.

Reuse evidence only while its inputs, verifier, configuration and environment still support it. A matching hash or a small edit does not prove that. When in doubt, verify more, up to everything.

## When Something Keeps Failing

- Retry only with a different hypothesis, implementation or verifier. Never weaken acceptance or loop silently.
- Count recurrence by symptom: the same stage and class of error. When it returns after two fixes, block the task even if each fix tried a new idea, and report whether the failing check protects a red line or should only flag the result.
- An attempt that consumed none of a budget's resource is not charged to it: fix and retry within these limits.
- Continue with independent tasks while one is blocked. When none is left, append `circuit-breaker`, set the spec `blocked` and report exactly what would unlock it.

## Final Review

When every task is done or superseded and nothing is blocked, run the final gate: every scenario on the actual candidate, its components working together, and the project's required checks. Record the revision tested, the scenarios covered and the evidence reused. If something fails, log it, reopen the task that owns it and go on.

When everything passes, set `awaiting-final-review`, show the demo steps and evidence, and stop. The mission is read-only until the user answers:

- **The user confirms:** close it.
- **A defect against an approved scenario, limit or artifact:** reopen its task and return to `running`.
- **A small, concrete change that conflicts with nothing approved:** log `scope-change`, add its observable to SPEC and a task for it to ROADMAP, return to `running` and do only that.
- **A larger or unclear change:** explain what it would alter and ask for approval of the amendment. When the user agrees, continue with `/cda-spec` in the same folder.

After a change, rerun the scenarios and checks it can affect, or the whole gate when the effect is uncertain. A broad wish such as "production-ready" names no defect. Only the user's confirmation closes a mission, never the agent's own pass.

To close: remove what can be recreated and keep the evidence behind every scenario; give a verdict on each fact worth keeping, as closing a task does; set `done` or, when the user cancels, `cancelled`; run `bash .claude/scripts/state.sh archive <folder>`, which repairs references and rebuilds the index; then run `bash .claude/scripts/knowledge-check.sh` if a knowledge file changed.

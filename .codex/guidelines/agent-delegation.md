---
paths: [".codex/agents/**"]
description: Choosing a delegate's model, consulting a stronger model with approval, briefing a worker and integrating its result.
when_to_use: Before spawning, resuming, or sending new work to a subagent, and when consuming its result.
tags: [subagents, delegation, model-routing, consult]
---

# Agent Delegation

`.codex/guidelines/ai-behavior.md` decides whether to delegate. This rule covers the model and how the unit runs. Routine delegation needs no approval; roles, context modes and tool arguments come from the active tool schema.

## Choose the Model by the Unit

Classify the unit by its ambiguity, breadth, consequence of a wrong answer and difficulty of verification, then take the lowest class that can do it reliably:

| Class      | Typical unit                                                                                                                                       | Model / effort   |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| `routine`  | focused search, inventory, lookup, extraction, mechanical or tightly constrained edit                                                              | `luna` / `high`  |
| `standard` | bounded implementation or debugging with clear contracts and local verification; review against stated criteria whose findings the parent verifies | `sol` / `medium` |
| `complex`  | ambiguous cross-file debugging, architecture-sensitive reasoning, review or integration whose errors are hard to verify                            | `sol` / `max`    |
| `maximum`  | long-horizon, highly ambiguous work, or a unit whose cheaper attempt showed a capability limit                                                     | `astra` / `high` |

Use `luna` / `low` only for mechanical lookup, extraction or transformation whose result is easy to check.

- Before each spawn, state the decision in the session: unit → class → model and effort → reason. Set both in the spawn arguments; omitting them selects the parent's profile, which must then suit the unit. If a full-history fork forces inheritance, use a reduced-context mode with a self-contained brief.
- The parent's model and effort are separate hard ceilings, with the order `luna` → `sol` → `astra`. Cap each one, then check that the capped profile can still do the unit; if not, narrow the unit or do it locally. An `astra` / `high` parent caps `complex` work at `sol` / `high`. Do not pass on an xhigh, max or ultra effort just because the parent runs at it.
- Go above a ceiling only when the user explicitly asks for it for that unit. A project instruction, urgency, a retry or "be thorough" is not such a request, and an unclear or unsupported override is never resolved upward. When a model lacks the ideal effort, take the nearest lower one it supports.
- `luna`, `sol` and `astra` are family names, not API identifiers. Resolve each against the current `spawn_agent` catalog and pass the exact identifier it shows. When it does not show which member is current, do not guess from memory or fall back silently to an older generation: use a known suitable profile within the ceilings, or work locally.
- A resume or follow-up that changes the unit gets a new decision. If the tool cannot change the profile, use a new delegate or do the unit locally.
- When the runtime shows the profile actually used, correct a mismatch before sending more work. When it does not, do not claim it was verified.
- A wrong result usually means missing context or an unclear scope. Retry once with a corrected brief, then take the unit over.
- A project's own specialist agents keep their own model and invocation limits.

## Consult Above the Ceiling

A consult is one read-only question to a profile above the ceilings, and it runs only after the user approves it for the problem in hand. Propose it when `.codex/guidelines/ai-behavior.md` gives a sign for it.

- **Ask:** one question to the user that gives the question for the advisor, the sign you observed and the lowest model and effort above the ceilings that fit. An approval covers one consult, including clarifying follow-ups to the same advisor. A refusal settles that problem until new evidence appears.
- **Independence:** start the advisor in a reduced-context mode with a self-contained prompt, never a full-history fork, and read-only. The brief holds the question, the user's constraints in their own words, paths to the code and records, and each attempt with its observed result. Leave out your explanation of the cause and the answer you prefer, and tell the advisor to read the sources itself.
- **Verdict:** ask a closed question, not for improvements. The advisor answers first with one verdict: keep the current approach, make one change (the smallest that resolves the problem), or stop because the limit is real. Keeping and stopping are complete answers. A recommended change names the observed failure or measured cost it removes and is sized to the project as it is.
- **Afterwards:** the advisor edits nothing. Weigh its advice like any worker result, tell the user the verdict and where you depart from it, and continue at the session's model and effort.

## Brief and Integrate

- A worker may see all, part or none of the conversation, so give it a self-contained assignment: the outcome and its limits, the files it may edit or the read-only question, how to return changes, and what evidence to report. Say that it is the worker for this unit, not the control session, and that inherited history is only reference.
- Give parallel writers separate files, and tell them not to revert or overwrite others' work.
- Do not run more parallel workers than a shared serial resource, such as a render queue, a build lock or one device, can serve promptly. They add no speed, and a worker that waits past its prompt cache's lifetime pays to write its whole context again. Let workers prepare the work and return the command, and run the long job from the parent.
- While a delegate runs, do other work that needs nothing from its output. Do not redo its question, and do not read silence as failure; inspect or steer it before taking over.
- Know whether the worker shared your filesystem. If it did, its edits are already there: read the diff. If it worked in isolation, review the patch before applying it. Subagents do not commit, merge or push; the parent does, under `.codex/guidelines/git-workflow.md`.
- Verify the combined result, treat returned facts as evidence to check, and consume every required result before calling the work complete.
- When a delegation must outlive the session, record it as one line in the task or spec: unit, profile, expected output and where it goes.
- A task's `delegation:` field records a strategy, not permission: `none` does not forbid delegating, `strategy-only` suggests a split, and `authorized` names a plan the user chose.

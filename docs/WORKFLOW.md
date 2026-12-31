# CLAUDART Workflow Guide

[Tiếng Việt](WORKFLOW_VI.md) · [README](../README.md)

This guide explains how to work with CLAUDART once it is installed: what a session looks like, how big a piece of work should be, what you will be asked to review, and where information is kept.

It describes behavior, not every rule. The exact contracts the agent follows live in `.claude/rules/` and `.claude/skills/` (Claude Code) or `.codex/guidelines/` and `.agents/skills/` (Codex).

## 1. A normal session

```text
/cda-start  →  do the work  →  /cda-checkpoint
```

**Start.** `/cda-start` (or `$cda-start`) shows what is in progress, what waits on you, what has gone stale and which later items are due. It is deliberately light. If your message already names the work, the agent goes straight on with it.

**Work.** Ask for what you need. The agent picks the right size of work (see below).

**Checkpoint.** Run `/cda-checkpoint` at a natural stopping point, before a long break, or in the middle of a hard investigation when the context is nearly full. It:

- compares open work with what is really in the code and Git;
- writes the lessons and facts of the session where they belong, without asking first, and tells you which, so you can reject one;
- rewrites `CONTEXT.md`, whose first section says exactly where the next session begins, including the working hypothesis and what was ruled out;
- reads your own messages back from the transcript when the session was compacted, so something you said once is not lost;
- commits, then reports what waits on you.

Claude Code and Codex read and write the same `.claudart/` folder, so you can switch tools between sessions. Use them one after another, not at the same time on the same files.

## 2. Pick the size of the work

| Mode               | Use it when                                                        | What gets saved                 |
| ------------------ | ------------------------------------------------------------------ | ------------------------------- |
| Just ask           | The change is small and clear                                      | Nothing extra; Git history only |
| Task (`/cda-task`) | Work needs a plan that survives interruption, or you asked for one | One `TASK.md`                   |
| Spec (`/cda-spec`) | A whole mission with several phases that you approve once          | A folder in `.claudart/specs/`  |

Touching many files does not by itself need a plan. A running spec replaces tasks for its scope.

## 3. Tasks

`/cda-task <task>` creates `.claudart/tasks/YYYY-MM-DD-NNN-<slug>/TASK.md`. That one file is the only place that holds the state of the work: the next action, the goal, the steps with a check for each, the acceptance criteria, the decisions and the outcome. Another session, or a cheaper model, can continue from it. Extra files go in `artifacts/` only when they are really needed.

### What you see

You are never asked to read `TASK.md`. When the plan is ready, the agent tells you in about one screen what is wrong now, what will be true afterwards, the steps in plain words, and what you will have to check or decide. If you only asked for a plan, it waits for your "go". If you already asked for the work, it starts.

### Who signs off

- **The agent** closes the task when every criterion can be checked objectively, such as "a failed request re-enables the submit button", or when only the agent uses the result.
- **You** sign off when the result needs your judgment, a device or account the agent cannot reach, or when you asked to approve it.

When you are the reviewer, the agent finishes everything it can check, shows you the actual result and asks only for the judgment that is left. Say "looks good" or "close it" to finish, or describe the problem to reopen the task. Only you may postpone or cancel work that belongs to the task.

When a task closes, the agent decides for each thing it learned whether a later session will need it, saves what qualifies as knowledge and tells you. The folder then moves to `tasks/done/`. Work that comes up after acceptance is a new task.

```text
planning ──go──▶ in-progress ──agent proves all──▶ done
                     │
                     └──agent work finished──▶ awaiting-review ──you confirm──▶ done
                                                     └──you report a problem──▶ in-progress
```

A task can also be `blocked` or `cancelled`. To resume one later, name it.

## 4. Specs for large work

`/cda-spec <mission>` interviews you, may build a small proof of concept, and writes a plan detailed enough to run without the original conversation. It does not write the product code.

| File         | Holds                                               |
| ------------ | --------------------------------------------------- |
| `SPEC.md`    | Approved intent, acceptance scenarios, scope limits |
| `ROADMAP.md` | Phases and work items, each with a check            |
| `NOTES.md`   | Open reasoning and pitfalls                         |
| `LEDGER.md`  | Evidence log, append-only                           |
| `artifacts/` | Approved proof-of-concept files                     |

You approve `SPEC.md` and `ROADMAP.md` once. That approval covers all work inside the scope; a material change of scope needs a new one.

`/cda-spec-run <slug>` then works through the roadmap: implement, verify, record evidence, move on. A failed check is retried only with a different idea, and when the same failure returns after two fixes the agent stops that item and tells you what would unlock it.

When everything passes, the agent stops at `awaiting-final-review`. Only you mark the spec done.

## 5. Where information goes

| Store                     | Holds                                       | Does not hold                              |
| ------------------------- | ------------------------------------------- | ------------------------------------------ |
| `CONTEXT.md`              | What is true now, to resume work            | History, reference material                |
| `LATER.md`                | Things to pick up on a later date           | Work in progress                           |
| `OWNER.md`                | How you want to work with the agent         | Code conventions, secrets                  |
| `JOURNAL.md`              | Decisions made outside a task, costly work  | Instructions, a log of steps               |
| `rules/` or `guidelines/` | How the agent should behave                 | Facts about the project                    |
| `knowledge/`              | What the agents found out about the project | Plans, guesses, work in progress           |
| `tasks/`, `specs/`        | Work, its evidence and its history          | General project documentation              |
| `docs/`                   | What the project is, its goal, how it runs  | Dated update notes, test results, task IDs |

The task and spec lists, `tasks/index.md` and `specs/INDEX.md`, are generated by a script from the work files. Nobody edits them.

**Owner profile.** When you correct the agent or state a lasting preference, it adds one dated line to `OWNER.md` and tells you. The file holds only what applies whatever the work is. What concerns one area goes to its rule, a fact to knowledge, and a statement about the product to its document. A one-time approval is never recorded as a standing one. When an entry makes the agent stop or choose another way, it names the entry, so you can correct one that no longer fits. Your current instruction always wins over the file.

**Knowledge.** A fact belongs here when it would still be true and useful if the current task were cancelled tomorrow, and no code, schema or document already states it. A solved problem that could come back is recorded under its symptom, with its cause and whether the environment has been fixed. The agent looks here before it investigates anything.

**Project documents.** A new project starts with one page, `docs/product.md`: the goal, who it is for, the direction, what it will not do and the next big milestone. Pages for architecture, development or operations are added only when there is something to say that the code cannot show. You decide what these pages say; what agents find out goes to knowledge. When a milestone is finished it leaves the page, and Git keeps the history. A project that already has maintained pages keeps its own layout.

**Cleaning.** `/cda-tidy` cleans documents, knowledge and current state when they have grown stale or noisy. It also moves entries of `OWNER.md` that concern one area to where they belong. Each run reviews only what changed since the last one, and a checkpoint suggests it when the product page has grown too long.

**Checking.** A read-only script looks for broken structure, metadata and links. It cannot tell whether a statement is true. Run the line for each layer you installed:

```bash
bash .claude/scripts/doctor-check.sh --layer claude
bash .codex/scripts/doctor-check.sh --layer codex
```

## 6. Git

- The agent makes **local commits** of verified work, unless your global settings, the repository or you say otherwise.
- It stages only what its work changed and never adds AI attribution or agent-named branches.
- State edits inside an open task are committed together at the next boundary, such as a finished phase, a task close or a checkpoint.
- It never pushes, merges, rebases, tags or changes Git configuration without your explicit permission.
- A spec can set `commits: per-task` (default), `per-phase` or `user` (no automatic commits).

## 7. Helper agents

The agent may give a bounded part of the work to a helper when that runs things in parallel, keeps a large search out of the conversation or adds an independent look. It picks the cheapest model that can do the part, never one above the session's own unless you ask, and it checks and integrates the result itself.

## 8. Commands

| Claude Code            | Codex                  | Purpose                                  |
| ---------------------- | ---------------------- | ---------------------------------------- |
| `/cda-start`           | `$cda-start`           | Orient a session                         |
| `/cda-checkpoint`      | `$cda-checkpoint`      | Save state, lessons and facts            |
| `/cda-task <task>`     | `$cda-task <task>`     | Create or resume a task                  |
| `/cda-spec <mission>`  | `$cda-spec <mission>`  | Create and approve a spec                |
| `/cda-spec-run <slug>` | `$cda-spec-run <slug>` | Run an approved spec to final review     |
| `/cda-whiteboard`      | `$cda-whiteboard`      | Explain something as a visual with notes |
| `/cda-tidy`            | `$cda-tidy`            | Clean documents, knowledge and state     |
| `/cda-upgrade`         | `$cda-upgrade`         | Update CLAUDART from upstream            |

A workflow runs only when you ask for it, by command or in words.

## 9. Installed layout

```text
CLAUDE.md          # Claude Code loader
AGENTS.md          # Codex loader
.claudart/         # shared state: CONTEXT, OWNER, JOURNAL, knowledge/, tasks/, specs/
.claude/           # Claude Code: skills/, rules/, references/, scripts/
.codex/            # Codex: guidelines/, references/, scripts/, config.toml
.agents/skills/    # Codex skills
```

You get only the layers you installed. Tasks, specs and knowledge topics appear as the project grows.

To upgrade an existing installation, run `/cda-upgrade` (or `$cda-upgrade`); it follows [INTEGRATE.md](../INTEGRATE.md). To contribute to CLAUDART itself, see [CONTRIBUTING.md](../CONTRIBUTING.md).

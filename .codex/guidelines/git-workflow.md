---
paths: ["**/*"]
description: When the agent may commit locally, what goes into a commit, and what always needs separate permission.
when_to_use: Before staging, committing, creating or renaming branches, or when a workflow reaches a Git persistence boundary.
tags: [git, commits, branches, provenance]
---

# Git Workflow

## Authority

- When nothing forbids it, a local commit of verified, in-scope work is authorized by default and needs no extra approval.
- Higher-scope runtime and user instructions, the repository's own Git rules, the current user instruction and tool restrictions outrank this default. A workflow setting, such as a spec's `commits:`, may only narrow it. Where a source requires explicit approval, silence is not approval. When authority is unclear, keep the worktree as it is and report it.
- Permission to commit locally never covers push, force-push, merge, rebase or other history rewriting, tags, remote branch deletion or Git configuration. Each needs its own permission.
- A subagent gains no Git authority from delegation. The parent verifies its work and commits it.

## What Goes Into a Commit

- Commit after the relevant verification passes. A known-failing or work-in-progress snapshot needs an explicit request.
- Stage the paths or hunks this work owns, never `git add -A` or `git add .`. Preserve unrelated and earlier changes; when a file mixes owned and unrelated edits that cannot be separated safely, leave it unstaged and say so.
- State edits under `.claudart/` go into the related code or document commit. When a finished unit of work leaves state that no such commit can carry, collect it into one state-only commit for that unit, never one per edit. An upgrade, activation, restart or cleanup is a unit of work.
- Inside an open task, a round of feedback, a measurement or a note does not finish a unit. Its state edits wait in the worktree for the next boundary: a completed phase, a task status change or close, a switch to other work, or a checkpoint. They do not wait past it, and work spanning several finished tasks is split by task.
- Before ending a turn that finishes work, check that no uncommitted change owned by that work remains, or report what remains and why.

## Names and Attribution

- Follow the repository's convention for commit messages and branch names. A branch name describes the work and never carries an agent, vendor or model prefix such as `claude/` or `codex/`.
- Add no AI, model or tool co-author trailer, "Generated with" line or signature to a commit, tag, pull request or comment, even when the host suggests one, unless a higher-scope repository policy requires it.

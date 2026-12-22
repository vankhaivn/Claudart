# Contributing to CLAUDART

First off, thank you for considering contributing to **CLAUDART**! It's people like you that make CLAUDART a powerful, universal "brain" template for everyone.

> **Repository-only workflow.** The Git/GitHub conventions in this file govern contributions to the `vankhaivn/Claudart` source repository only. They are not part of the CLAUDART runtime/template installed into downstream projects. Downstream repositories own their own issue, branch, commit, PR, and merge workflow.

## How Can I Contribute?

### 1. Reporting Bugs

Before opening a bug report, search existing GitHub Issues and pull requests to avoid duplicate tracking.

For a new bug, open an Issue with:

- a clear, Conventional Commit-style title when practical, such as `fix: ...`;
- the observed problem and expected behavior;
- reproduction steps or the smallest executable example available;
- relevant environment/version details;
- acceptance criteria for considering the bug fixed.

### 2. Suggesting Enhancements

Search existing Issues and pull requests first. For a new enhancement, open an Issue that explains:

- the problem or limitation being addressed;
- the desired outcome;
- why the change is broadly useful to CLAUDART users;
- acceptance criteria;
- important non-goals or compatibility constraints.

### 3. Contributing Code

Propose a rule, workflow or check only for a mistake that really happened or a contract the agent cannot find out for itself. Leave out what a capable model does anyway: every line of an installed rule costs attention in every project. When a script can hold the contract, write the script instead of a longer rule.

Use the repository Git and GitHub workflow below for CLAUDART source changes. Write a shared contract once, on the Claude side, and run `npm run sync:codex` to derive the Codex files. Project state lives in `.claudart/`, shared by both adapters. Distribute only empty OWNER/CONTEXT/JOURNAL and knowledge/task/spec seeds; never commit live maintainer work into the installable state payload.

If you've changed APIs, commands, or the knowledge contract, update both English and Vietnamese documentation where a mirrored page exists.

### Write current-state contracts, not transition narratives

When a change replaces an existing behavior, policy, schema, workflow, or instruction contract with a new one, make the final canonical surfaces describe the **current state directly**. Runtime instructions, installable templates, user-facing docs, and regression tests should stand on their own as if the superseded contract were not needed to understand the present behavior.

- Remove transition-only wording such as "previously X, now Y", "no longer X", or similar audit narration when the old state has no current operational meaning.
- Do not keep retired rule text or literals in regression tests merely to assert that they disappeared. Prefer assertions for the current positive contract.
- Keep historical rationale in Issue, pull-request, and commit history when it materially helps review; do not copy that history into canonical product guidance by default.
- Ship no machinery that exists only to carry installations across an upstream rename or layout change: no legacy aliases, installer cleanup, fingerprint tables, fixtures, tests, or upgrade notes tied to a superseded command, skill, or path. Downstream agents reconcile upstream changes through the generic `INTEGRATE.md` protocol.
- Preserve old-state details only when they are themselves part of a live requirement, such as rollback/recovery or user-facing audit/history.
- An absence assertion is appropriate only when that absence is a current security, compatibility, or correctness invariant, not as a memorial of the implementation path.

Before opening or refreshing a PR that replaces a contract, review the **final file state**, not only the diff. Scan changed canonical surfaces for stale transition wording, superseded literals, unnecessary legacy/audit notes, and migration-only machinery, and remove them unless one of the live-requirement exceptions above applies.

## Git and GitHub Workflow

CLAUDART uses a lightweight GitHub Flow:

**issue when non-trivial → short-lived branch from current `main` → coherent commits → focused PR → merge → branch cleanup**.

`main` is the integration branch. Keep one logical change per branch and pull request, and do not reuse a merged branch for new work.

The owner may commit small, self-explanatory changes directly to `main`, without an Issue, branch, or pull request. Every other change follows the steps below.

### Step 1 — Reuse or open an issue

Before creating a branch, search relevant open Issues and pull requests. Reuse existing tracking when it already owns the work.

Create an Issue before branching when the change is a bug, feature, enhancement, workflow/behavior change, compatibility change, non-trivial multi-file/refactor effort, or requires durable acceptance criteria/design discussion.

A separate Issue is optional for a truly trivial, self-explanatory maintenance change such as a typo, tiny documentation correction, or metadata-only edit with no meaningful design decision or follow-up value. Avoid tracking noise for its own sake.

A useful Issue contains **Problem**, **Desired outcome**, **Acceptance criteria**, and **Non-goals**. If implementation discovers a distinct problem outside the tracked scope, create a new Issue instead of silently growing the current change.

### Step 2 — Create a typed branch from `main`

Start from the current `main` branch. When an Issue exists, name the branch:

```text
<type>/<issue-number>-<kebab-case-slug>
```

Examples:

```text
docs/2-git-contribution-workflow
fix/42-knowledge-check-paths
feat/57-agent-state-export
```

For an issue-free trivial change, use `<type>/<kebab-case-slug>`.

Allowed types normally mirror Conventional Commits: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `ci`, `build`, `perf`, and `revert`.

Branch names should be lowercase, concise, and describe the purpose of the change. Avoid generic prefixes such as `feature/`, `update/`, or `work/`, and avoid personal names or agent/model/tool names unless that name is actually the subject of the change.

Do not branch from another feature branch unless the work is intentionally stacked and both PRs make that dependency explicit.

### Step 3 — Make coherent Conventional Commits

Use this subject format:

```text
<type>(<optional-scope>): <imperative summary>
```

Examples:

```text
docs(workflow): define issue and branch conventions
fix(checker): reject stale knowledge routes
feat(agents): add bounded review role
```

Keep subjects concise (target at most 72 characters), imperative, and specific. Add a body when the reason, trade-off, migration note, or non-obvious validation matters.

Each commit should be one coherent, reviewable step and leave the branch in a sensible state. Avoid final-history messages such as `WIP`, `fix stuff`, `updates`, or `address comments`. Squash or reword temporary fixups before merge when safe.

Do not add `Co-authored-by` trailers for AI models, coding agents, tools, or vendors unless the user explicitly requests that attribution. Do not invent human co-authors.

Do not rewrite or force-push a branch other contributors may be using without explicit coordination.

### Step 4 — Open a focused pull request

Open the PR against `main` unless it is an explicitly documented stacked change. Use a draft PR when the **change itself** is still incomplete or intentionally not ready for review. A tool/runtime limitation that prevents one local validation command from running should be reported in the PR; it does not by itself require the PR to remain draft.

PR titles should be Conventional Commit-compatible and describe the final change. The PR body should include:

- **Summary** — what changed;
- **Rationale** — why it is needed when not obvious;
- **Validation** — exact checks/tests and results, including anything not run;
- **Risks / notes** — compatibility, follow-up, or limitations when relevant;
- `Closes #<issue>` when the PR completes a tracked Issue.

For visible UI changes, include screenshots or equivalent rendered evidence when practical.

Before merge, validate the changed scope. The repository baseline is:

```bash
git diff --check
npm run check
```

Also run targeted validation required by the changed area, inspect the actual changed-file list/patch, and confirm unrelated work did not enter the branch. If an agent/tool environment cannot execute a required command, state that clearly instead of claiming success; the maintainer decides whether the missing check blocks merge or should be run elsewhere. If `main` moved materially or conflicts exist, update the branch safely before merge.

Opening a PR does not authorize merging it. AI-assisted contributors must not merge, enable auto-merge, or close a PR unless the user explicitly asks.

### Step 5 — Merge deliberately

**A merge commit is the default.** It keeps the branch's commits on `main` and marks the pull request boundary, so clean up temporary commits before merge.

Use **squash merge** only when the branch history is not worth keeping. Keep the squashed title Conventional Commit-compatible so `main` history stays searchable by change type.

Use **rebase merge** only when the maintainer intentionally wants a linear history for that change.

### Step 6 — Clean up after merge

After merge:

- treat the merged branch as finished and do not add new work to it;
- delete the remote feature branch when possible;
- return to `main`, update it from the remote, and prune stale refs before starting the next change;
- confirm the linked Issue closed, or update/close it explicitly when needed;
- create a fresh Issue/branch for follow-up work rather than reopening the merged branch.

## Repository-Local Agent Guidance

The root `CLAUDE.md` and root `AGENTS.md` in this source repository are intentionally **repository-only** pointers to this contribution workflow. They remain separate from the installable source templates `.claude/CLAUDE.md` and `.codex/AGENTS.md`; the installer relocates those templates to downstream root `CLAUDE.md` and `AGENTS.md` respectively.

Do not move this repository Git workflow into `.claude/rules/`, `.codex/guidelines/`, `.agents/skills/`, `install.sh`, or the downstream integration payload. A downstream project may use trunk-based development, GitFlow, GitHub Flow, Gerrit, stacked PRs, or another process entirely; CLAUDART must not overwrite that choice.

## Understanding the Architecture Structure

If you're contributing new logic, please adhere to our directory structure:

- `.claude/`: the Claude Code layer and the source of every shared contract. `skills/` holds one folder per workflow, `rules/` what the agent follows, `references/` what a workflow reads only when it needs it, and `scripts/` dependency-free helpers.
- `.codex/` and `.agents/skills/`: the Codex layer. `tools/sync-codex.mjs` derives it from the Claude layer by changing paths and invocation syntax; scripts stay byte-identical. Never edit a derived file by hand. The tool lists the few pairs that are written by hand on both sides because the runtimes really differ: the loaders, the delegation rule and transcript recovery. Those pairs keep the same `##` headings and the same intent.
- `.claude/CLAUDE.md` and `.codex/AGENTS.md`: the installable root loaders. The installer copies them to `CLAUDE.md` and `AGENTS.md` at a project root; they are distinct from this repository's own root files.
- `.claudart/`: the empty state seeds. The two index seeds are the output of `state.sh index` on an empty state.
- `INTEGRATE.md`: the protocol an agent follows to merge or upgrade CLAUDART in an existing project. Keep its overview of the contents in step with the payload.

Tests exercise scripts, the installer and the structure of the payload. Do not pin the wording of a rule in a test.

Knowledge-check fixtures must be anonymous and synthetic: do not copy proprietary repository names, absolute home paths, source bodies, credentials, or other downstream project data into this repository.

## Pull Request Review

1. Maintainers review the PR for scope, correctness, mirrored Claude/Codex intent where applicable, and validation evidence.
2. Requested changes should stay within the tracked Issue/PR scope; create a separate Issue for unrelated follow-up work.
3. Once approved and sufficiently validated for the change, merge using the strategy above.

Thank you for making CLAUDART smarter! 🚀

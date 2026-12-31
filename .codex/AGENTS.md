# CLAUDART Project Memory

## Project

<!-- Two or three sentences: what this project is, and a link to docs/product.md once it exists. Add project-specific routes below. -->

## How This Project Is Set Up

`.claudart/` holds the project's state, shared by Claude and Codex: `OWNER.md`, `CONTEXT.md`, `JOURNAL.md`, `knowledge/`, `tasks/` and `specs/`. It is the only state store; never create another or fall back to one. `.codex/` holds the guidelines, references and scripts that work on it, and `.agents/skills/` the workflows. Changing the runtime changes the tools, not the scope, approvals, evidence or review gates of the work.

At the start of every session read `.codex/guidelines/ai-behavior.md`, the universal behavior, and `.claudart/OWNER.md`, the working agreement with the owner.

- Read `.claudart/CONTEXT.md` before meaningful work, and only the task or spec the work belongs to. The current instruction outranks saved state.
- A saved line about something outside the repository, such as data, a deployment or an action the user was to take, is a dated note. Check it again before a diagnosis or advice relies on it.
- Other sessions write the same shared files. Read one again just before changing it, and keep unresolved work that is not yours.
- Use paths from the repository root, also from a nested directory.

## Look in Knowledge First

Knowledge holds what earlier sessions established that the code and the project's documents do not state, such as what lies outside the repository and how its parts fit together. Before you investigate how something works, where it is or why it is so, look there: `.claudart/knowledge/INDEX.md`, then the map and topic that match, within the fixed budget of `.codex/guidelines/knowledge-management.md` and before its wider search. That holds whether you were about to search source, read history or inspect a live system, and also when the request names where to look. A keyword search that finds nothing does not show that nothing is recorded.

## Read When It Applies

- `.codex/guidelines/code-health.md` when changing or reviewing code or tests, and before starting a job expected to run longer than about ten minutes.
- `.codex/guidelines/git-workflow.md` before staging, committing or naming a branch.
- `.codex/guidelines/task-management.md` when creating, running, resuming or closing a task, and when direct work is about to run for hours or unattended, or reaches a second session, a second round of review or a decision later work must respect. Small, clear work needs none.
- `.codex/guidelines/spec-workflow.md` when writing or running a spec.
- `.codex/guidelines/agent-delegation.md` before giving work to a subagent and when using its result.
- `.codex/guidelines/knowledge-management.md` when looking up or judging project knowledge.

Do not read every guideline at the start. A new project guideline in `.codex/guidelines/` needs `paths: [...]`, `description`, `when_to_use` and `tags: [...]` frontmatter, with narrow paths, and a line here.

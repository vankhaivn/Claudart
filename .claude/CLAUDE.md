# CLAUDART Project Memory

## Project

<!-- Two or three sentences: what this project is, and a link to docs/product.md once it exists. Add project-specific routes below. -->

## How This Project Is Set Up

`.claudart/` holds the project's state, shared by Claude and Codex: `OWNER.md`, `CONTEXT.md`, `JOURNAL.md`, `knowledge/`, `tasks/` and `specs/`. It is the only state store; never create another or fall back to one. `.claude/` holds the rules, skills, references and scripts that work on it. Changing the runtime changes the tools, not the scope, approvals, evidence or review gates of the work.

Universal behavior: @.claude/rules/ai-behavior.md

Working agreement with the owner: @.claudart/OWNER.md

- Read `.claudart/CONTEXT.md` before meaningful work, and only the task or spec the work belongs to. The current instruction outranks saved state.
- A saved line about something outside the repository, such as data, a deployment or an action the user was to take, is a dated note. Check it again before a diagnosis or advice relies on it.
- Other sessions write the same shared files. Read one again just before changing it, and keep unresolved work that is not yours.
- Use paths from the repository root, also from a nested directory.

## Look in Knowledge First

Knowledge holds what earlier sessions established that the code and the project's documents do not state, such as what lies outside the repository and how its parts fit together. Before you investigate how something works, where it is or why it is so, look there: `.claudart/knowledge/INDEX.md`, then the map and topic that match, within the fixed budget of `.claude/rules/knowledge-management.md` and before its wider search. That holds whether you were about to search source, read history or inspect a live system, and also when the request names where to look. A keyword search that finds nothing does not show that nothing is recorded.

## Read When It Applies

- `.claude/rules/code-health.md` when changing or reviewing code or tests, and before starting a job expected to run longer than about ten minutes.
- `.claude/rules/git-workflow.md` before staging, committing or naming a branch.
- `.claude/rules/task-management.md` when creating, running, resuming or closing a task, and when direct work is about to run for hours or unattended, or reaches a second session, a second round of review or a decision later work must respect. Small, clear work needs none.
- `.claude/rules/spec-workflow.md` when writing or running a spec.
- `.claude/rules/agent-delegation.md` before giving work to a subagent and when using its result.
- `.claude/rules/knowledge-management.md` when looking up or judging project knowledge.

A new project rule in `.claude/rules/` needs `paths: [...]`, `description`, `when_to_use` and `tags: [...]` frontmatter, with narrow paths, and a line here. Import with `@` only what every session needs.

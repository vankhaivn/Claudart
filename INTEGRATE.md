# Integrate CLAUDART With Your Agent

**You are an AI coding agent** and your user linked this file, or ran `cda-upgrade`, to **adopt or upgrade CLAUDART** in the current project. CLAUDART is a plain-Markdown layer of workflows, rules and project state for Claude Code and Codex. Source: <https://github.com/vankhaivn/Claudart>, branch `main`.

This is a protocol, not an installer. Follow it from top to bottom. An installer cannot reconcile custom instructions, live state and earlier versions; you can.

- **Read freely, write only what is approved.** Never overwrite, delete or move content the project authored without showing the change and getting explicit approval.
- **Derive the difference in this run.** Never assume which version, features or layout the project started from.
- **"Custom" means authored by the project, not merely different.** A local file that matches an older upstream version is stale: replace it. Never keep an older upstream value, such as a narrower permission or default, as a presumed customization or for safety.

## Step 0 — Diagnose, Then Fetch

1. Work from the project root. Run `git status --short`, note unrelated work and leave it alone.
2. List the shared state and AI paths: `.claudart/`, `.claude/`, `.codex/`, `.agents/skills/`, every `CLAUDE.md` and `AGENTS.md`, and other commands, agents, rules, memory or work systems that overlap.
3. Pick the layers: the user's choice first, otherwise the layers already installed, otherwise the runtime you are running in, stated as an assumption in the plan.
4. Pick the scenario for each layer:
   - **A — Adopt:** no real AI layer yet; a bare loader file is fine.
   - **B — Merge:** the project has its own agents, commands, rules or memory.
   - **C — Upgrade:** CLAUDART files are present.
5. Read `.claudart/VERSION` when present. Each line names the upstream commit a layer was installed or last reconciled from. A missing line or `unknown` means there is no recorded base.
6. Get upstream into a new, empty directory that belongs to this run alone: the host's session scratch directory, or one made with `mktemp -d`. Other projects may be integrating at the same time, so never use a fixed shared path. Below, `<src>` stands for that directory's literal absolute path; write the path itself in every command, not a shell variable.

   ```bash
   git clone --branch main https://github.com/vankhaivn/Claudart <src>
   ```

   When the user names an upstream commit, run `git -C <src> checkout --detach <commit>`, and stop if `git -C <src> merge-base --is-ancestor <commit> origin/main` fails. That commit is then current upstream for every step.

   If cloning is impossible, fetch the raw files you need from `https://raw.githubusercontent.com/vankhaivn/Claudart/<main or the commit>/<path>`. Without history, keep ambiguous differences and show exactly what is uncertain.

7. List the real payload of the selected layers from `<src>`. Use `install.sh` to see what is shipped and where it lands. Do not run it in scenario B or C, and never with `--force`.

## What CLAUDART Contains

Orientation only; the source tree is authoritative.

- **Shared state, `.claudart/`:** `OWNER.md`, `CONTEXT.md`, append-only `JOURNAL.md`, an optional `LATER.md`, `knowledge/`, `tasks/`, `specs/`, and `VERSION`, one `<layer>: <commit>` line for each installed layer (`claude`, `codex`), written only by the installer and this protocol. Upstream ships empty seeds; everything else there belongs to the project.
- **Claude layer:** root `CLAUDE.md` (from `.claude/CLAUDE.md`, not installed a second time under `.claude/`), `.claude/rules/`, `.claude/references/`, `.claude/scripts/` and `.claude/skills/cda-*`.
- **Codex layer:** root `AGENTS.md` (from `.codex/AGENTS.md`), `.codex/guidelines/`, `.codex/references/`, `.codex/scripts/`, `.codex/config.toml` and `.agents/skills/cda-*`.

Both layers use the same state. Only the current format is supported, and upstream ships no compatibility or migration code. Report work kept in an older format and leave its files as they are; converting or moving them needs its own approval.

## Step 1 — Work Out the Difference

Sort what you find into four kinds:

- **Template files** track upstream: skills, rules, guidelines, references, scripts, config.
- **Loaders and routers** mix both: keep the project's routes and order.
- **Live state** is everything under `.claudart/`: preserve it.
- **Project content** is anything the project authored for itself: preserve it.

**Scenario A.** Add the payload and the empty seeds. Splice CLAUDART's routes into an existing loader instead of replacing it.

**Scenario B.** For each CLAUDART concept: a path only upstream has is an addition; the same concept in another file is a choice for the user (keep one, merge, or keep both with distinct triggers); the same filename is a merge that keeps the project's content. Two systems must never silently own the same job. Bring everything an accepted concept needs, including the files that route to it or check it.

**Scenario C.** With a recorded base, compare three versions of each template file: the base (`git -C <src> show <base>:<source-path>`), the local file and current upstream. Map relocated paths, such as root `CLAUDE.md` to `.claude/CLAUDE.md`.

- Local equals base: stale. Take upstream verbatim.
- Local differs from base: only that difference is project content. Carry it onto current upstream, for example with `git merge-file`, and show any conflict.
- Cite the reason for each group of upstream changes from `git -C <src> log --format='%h %s%n%b' <base>..HEAD -- <source-path>`.

Without a base, point to the exact lines you believe the project authored and check them against history:

```bash
git -C <src> log --all --follow -- <path>
git -C <src> log -S'<distinctive local phrase>' --all -- <path>
```

A path without any history may have been installed from another upstream folder. Search by name before calling it project content:

```bash
git -C <src> log --all --name-status -- '*<file or folder name>*'
```

If it is still ambiguous, ask about those lines, showing the commit that introduced the current value. Never settle it by keeping the older one.

**What upstream no longer ships.** Find out from history whether a path was renamed, merged into another or dropped.

- An unmodified template file is retired. Name what replaces it, or say that nothing does.
- A customized one is not retired silently: show the project's own lines and propose where they go.
- What a retired workflow produced, such as documents, stays. Retiring a tool never authorizes deleting its output.
- A state file the current contract does not name will never be read again. Read it now, even when the installed skill says to leave it alone, and propose moving its unresolved content to the state file that owns such content today, for example under Start Here in `CONTEXT.md` or in the task it belongs to. Without that approval, keep the file and report it.
- Search the whole project for the name of each retired path, workflow and agent, and for headings or section numbers a rewritten file no longer has. Point the project's own references at what replaced them.

**Generated indexes.** When current upstream generates a file the project has written by hand, such as a task index, look for content the generator would drop and propose where it goes. Move it there first, then run the generator and check that its diff drops nothing else.

## Step 2 — Present the Plan and Wait

Show the plan in the user's language, starting with what will change for them. Then list:

- the layers and the scenario of each;
- every path to replace, merge, relocate, retire or review, and why. Files added or replaced verbatim may be grouped by folder with a count;
- for each merge, what comes from upstream and what is kept; for each retirement, what replaces it;
- the state files, marked as preserved, and any content moved between them, any header replacement or `VERSION` change;
- the verification you will run, and that the verified result becomes one local commit, so the user can ask to see the diff first.

Wait for explicit approval. It covers this plan only, not cleanup you discover later.

## Step 3 — Apply Only What Was Approved

- Check `git status --short` again and protect unrelated or parallel work.
- Keep template files verbatim unless a merge was approved. Prefer moving project additions into project-owned rules, knowledge or loader sections, so the next upgrade is clean.
- Splice loaders and routers; never replace the project's routes or their order.
- Leave live state alone: never overwrite `OWNER.md`, `CONTEXT.md` or `JOURNAL.md`, and never replace task or spec workspaces, attachments, knowledge topics or maps. Three exceptions, when the approved plan names them:
  - move unresolved content out of a file nothing reads any more, or out of an index that is now generated. This only adds to the receiving file;
  - in `OWNER.md`, `CONTEXT.md` and open tasks and specs, replace the name of a retired path or workflow, or a pointer to a file this run emptied, and leave the rest of the entry as it is;
  - replace the comment block at the top of a state file when it differs from the current seed and the project did not write it, without touching a heading or an entry.
- Respect what the project deliberately left out, such as an excluded skill. Do not bring it back.
- Set `.claudart/VERSION` to `git -C <src> rev-parse HEAD` for each layer that is now fully reconciled, including a layer whose payload did not change since its base. Leave a partly reconciled layer's line as it is, remove the line of a payload whose files were all retired, and keep every other line.
- Do not touch `.env`, secrets, ignored private files or unrelated files.
- If an unplanned conflict or write appears, stop before it and present an amended plan.

## Step 4 — Verify and Commit

Verification writes only inside `<src>` or another directory this run created, never in the project.

1. Run `git status --short`, `git diff --name-status` and `git diff --check`. Every changed path was approved, every approved change was made, and unrelated work is untouched.
2. Compare each file meant to be verbatim with upstream using `cmp`. Unexplained drift is a failure.
3. Merged loaders and routers contain both the current CLAUDART routes and the project's own sections. Claude `@` imports resolve relative to the file that holds them. Every referenced skill, rule, script and path exists, no project file outside archived work and append-only records names a retired path, workflow or agent, and nothing loads `JOURNAL.md` automatically.
4. State bodies are unchanged except for the approved moves and names; a replaced comment block changed nothing below it.
5. Run the trusted upstream checker for each selected layer. It covers structure, metadata, local references and size, and runs the knowledge checker itself:

   ```bash
   bash <src>/.claude/scripts/doctor-check.sh --root "$PWD" --layer claude
   bash <src>/.codex/scripts/doctor-check.sh --root "$PWD" --layer codex
   ```

   Exit `0` means the mechanical checks passed, `1` means findings and `2` means it could not finish; `--help` says what is covered. Report findings about existing state instead of fixing them here.

6. When instructions were merged, or content moved between rules, knowledge and state, read the changed files and what they route to once more, looking for two instructions that disagree.

Fix a failure immediately only when the fix is inside the approved plan. Anything else needs a new approval.

When verification passes, commit only the approved paths as one local commit in the project's message convention, unless the project's Git policy or the user forbids it or the user asked to see the diff first. Never push or merge.

Report what changed for the user, what was preserved, retired or left for review, the checks and their results, and the commit. Integration never cleans the project's documents or state. When they need it, suggest `cda-tidy` as a separate request in a new session, where the updated instructions are loaded.

Finally remove `<src>` and any other directory this run created, by literal path. Never remove a directory this run did not create.

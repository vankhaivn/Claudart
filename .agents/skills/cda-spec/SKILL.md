---
name: cda-spec
description: Create or amend a mission spec that settles intent with the user and prepares a plan the agent can run under one approval. Use only when the user asks for it, by command or in words.
---

Read `.codex/guidelines/spec-workflow.md` first; it owns the files, approval and review. The argument is the mission. If it is empty, ask what the mission is. Send bounded work to `$cda-task`.

1. **Find or create.** Continue a matching draft; ask only when several fit. To amend an approved mission, set its SPEC back to `drafting` and work in the same folder. Otherwise create `.claudart/specs/YYYY-MM-DD-<slug>/` with a drafting SPEC and run `bash .codex/scripts/state.sh index`.
2. **Interview.** Look for the answer in the code, documents and knowledge before asking. Then ask the open question that decides the most, and record each decision where it belongs as it settles. Rejected and deferred ideas go to Must-NOT-Have.
3. **Prove the intent.** Build the smallest thing that settles what words cannot, such as a page, sample output or an example exchange, inside the workspace. It is never a second implementation. Name in SPEC which aspects the user approved; approving it does not approve the spec.
4. **Plan.** Write ROADMAP, LEDGER and a short NOTES. Delegate a broad, read-heavy survey when the criteria in `ai-behavior.md` apply. An amendment keeps existing evidence and finished work and adds only the approved change.
5. **Check** the plan as an executor who was not in the interview: a supported first use, no scenario without a task, complete `depends:`, a rehearsal before budgeted or live work, what each automatic stop protects, and checks that can really run without repeating each other.
6. **Present.** Set `poc-review`, rebuild the index, and tell the user in plain words what will be built, what will not, the phases, the decisions still open and the commit cadence. Say that approval covers the whole run within existing authority. When they approve, set `ready`. If they also asked for execution, continue with `$cda-spec-run` in this session.

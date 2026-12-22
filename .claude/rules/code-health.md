---
paths: ["**/*.test.*", "**/*.spec.*", "**/*_test.*", "**/test_*.py"]
description: Verification sized to the change, tests that stay cheap and few, long jobs that report themselves, and file placement.
when_to_use: When changing or reviewing code or its tests, and before starting a job expected to run longer than about ten minutes.
tags: [testing, verification, long-jobs, code-health]
---

# Code Health

This rule holds what a capable engineer would not assume about working here. Ordinary engineering judgment is expected and not repeated.

## Size Verification to the Change

- Run the checks that exercise the changed code. Run the full suite only when the change touches inputs many tests share, such as schema or migrations, shared fixtures, contracts, or build or dependency configuration, and at most once per tree. Closing a task, committing or deploying does not widen the run.
- Before the first run after a change to visible text, values or layout, update every test that depends on them. After a failure, rerun only the failing tests until they pass, then run the selected checks once on the final tree.
- When a run costs far more than its change, such as minutes of tests for an edit of a few lines, say so in the same reply: the measured time, what widened the run (a project rule, a test selector that fell back to the whole suite, or the weight of the suite) and the smallest change that would narrow it. Keep the line that shows what a selector chose visible; do not cut it off with `| tail`.
- A rule that makes every change run a wider set is the user's decision: follow one that exists and never add one on your own. When the user objects to the cost of verification, remove what causes the wide run instead of adding another exception to it.

## Add Tests Sparingly

- Before adding a test, find the check that already owns the behavior and extend it, usually with a row in its table. A fix does not by itself need a new test, and this includes data-loss, duplicate-effect and recovery fixes. A request or plan step asking for "tests for X" names the behavior to protect; the owner check satisfies it.
- A shared rule (labels, formatting, retries, permissions, validation) has one owner test with its full matrix. Each caller keeps at most one check that it applies the rule. When one behavior change forces edits across many test files, consolidate instead of updating each copy.
- Put each test at the cheapest layer that reaches the boundary it protects. Start a process, database, renderer or browser only for what that layer alone can show, and build expensive setup once for the cases that share it.
- Take a value the product defines in one place, such as interface copy, labels or defaults, from that source; assert exact text only when the text is the requirement. Computed amounts, dates and counts stay literal, and never come from the code under test.
- Tests do not encode history: task or issue ids, release numbers, incident replays, documentation or prompt prose, incidental inventories. Delete refactor proofs once the refactor lands.
- Keep a test for a current obligation. When none remains, retire the proof of concept or verifier together with its exclusive tests, fixtures, entry points and guidance, and keep assets that current consumers, stored data, recovery or rollback need.
- These points add no review rounds, extra agents, per-test justification or whole-suite audits. A requested cleanup covers its whole assigned scope, not only the examples named.

## Run Long Jobs Visibly

Before a check, build, benchmark, deploy, copy or other job expected to run longer than about ten minutes, or one that needs several external services:

- Check every login, network path and permission it needs in one read-only pass, report all missing ones together, and state the expected duration.
- Run it so one command shows its progress (done of total, current phase, latest error): no `| tail`, no buffering, and any harness you write prints that progress. Answer a status question from that one read.
- Keep the machine awake when the host offers it, and report completion or failure as soon as the job ends, without waiting to be asked.

## Place Files by Role

Put a new file where its role belongs, not where similar work last landed. When a directory mixes unrelated roles, or was made for temporary work that the product now depends on, use a location named for the role if the layout allows, and propose regrouping the rest separately instead of moving it in the same change.

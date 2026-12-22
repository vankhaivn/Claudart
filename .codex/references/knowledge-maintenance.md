# Knowledge Maintenance

Read this before creating, changing, routing or restructuring anything in `.claudart/knowledge/`. `.codex/guidelines/knowledge-management.md` decides what qualifies.

## When to Write

Write to knowledge when the user asks, when existing knowledge proved wrong or its source changed, or at a boundary that calls for it: closing a task or spec, checkpoint, or tidy. Otherwise note the fact in the task or spec that found it, where the next boundary picks it up.

## How to Write

1. Find the owner of each fact. When a source, schema or project document states it, update that owner within the authorized work and keep only a route. Otherwise extend the existing topic before creating one.
2. Do not grow a topic past 10 KiB. A new claim then goes to a new focused topic, or stays a candidate in its work record with the owner reported as needing a split. Correcting or removing a claim is always allowed; splitting or compacting a topic is a reviewed change.
3. Change a topic and its route in the same edit, and keep existing hooks, grouping, order and external routes. Never delete, retire or supersede a topic on your own judgment when its status is unclear.
4. Reduce a topic to routes one fact at a time: a fact another current source states becomes a route, and a fact no source states stays. Checking a topic against its sources does not make the facts they omit removable.
5. Never write secrets.
6. Run `bash .codex/scripts/knowledge-check.sh` after the last change, and fix what this change caused before calling the update done. `K133` on a source edited in the same change clears with its commit. If the checker is missing, stop and report it.

## Status and Observations

- `review-needed` means a named claim is unverified, conflicting or known to have drifted; `status_note` names it. It does not replace reducing a fact to a route.
- A topic may end with one `## Point-in-time observations` section for runtime or environment state the repository cannot confirm. Each entry starts with its date and states one fact, and a newer observation replaces the older. `status` and `last_verified` describe the rest of the topic, so an observation is never a reason for `review-needed`.
- `updated` changes when content changes. `last_verified` changes only after checking the evidence. Repairing a path changes neither.

## Topic Format

The checker enforces this grammar:

```yaml
---
name: example-service-contract
description: "Illustrative ownership and boundary facts for a synthetic service."
type: domain
status: active
updated: 2026-07-29
aliases:
  - "example service"
triggers:
  - "example boundary lookup"
scope:
  - "component:example-service"
  - "path:examples/service/**"
last_verified: 2026-07-29
sources:
  - "../../docs/example-service.md"
related:
  - "knowledge:example-adjacent-contract"
  - "rule:example-service-safety"
supersedes:
  - "knowledge:example-retired-contract"
verify: "Recheck when the synthetic example service contract changes."
sensitivity: internal
---
```

- Required: `name` (kebab-case, matching the filename), `description`, `type`, `status`, `updated`. An active topic also needs `last_verified` and at least one of `sources` or `verify`; any other status needs a `status_note`.
- `type` is `domain`, `architecture`, `integration`, `glossary`, `reference` or `agent-context`. `status` is `active`, `review-needed`, `superseded` or `retired`. `sensitivity` is `public`, `internal` or `restricted`.
- `description`, `verify` and `status_note` are double-quoted on one line. Lists use block form with double-quoted items. Other YAML forms and unknown fields are rejected.
- `sources` names only files that own or prove a claim, not files that were read. More than 10 means the topic is too broad or restates a document another source owns.
- `scope` items are `<selector>:<value>`, with selectors such as `path`, `component`, `platform`, `environment`, `version` and `symbol`. `related` items are `knowledge:<slug>`, `rule:<slug>` (Claude) or `guideline:<slug>` (Codex) and must exist; `supersedes` items are `knowledge:<slug>`.
- A topic over 4 KiB has at least two `##` sections, so a lookup can read one of them.

A map, `_maps/<domain>.md`, uses the same grammar with `type: map`, a status of `active` or `review-needed`, and no `related` or `supersedes`.

## Routes

Every route is one line without a date:

```markdown
- [Title](relative.md) — <compact hook> · <type|map> · <status>
```

- A small store routes from the root to topics. Add maps when it passes 24 active topics or the root passes 1,200 words; maps list topics only, never other maps.
- Every active topic is reachable from the root exactly once. A `review-needed` topic may stay unrouted while its ownership is unclear.
- A hook says when to open the topic. It does not summarize it or expose restricted details.

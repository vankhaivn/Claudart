---
paths: [".claude/references/knowledge-maintenance.md"]
description: How to look up project knowledge within a fixed budget, and what qualifies as knowledge.
when_to_use: When a task looks up project knowledge, judges whether a fact belongs there, or changes `.claudart/knowledge/`.
tags: [knowledge, memory, routing]
---

# Knowledge Management

`.claudart/knowledge/` holds durable facts about the project that no source code, schema, generated reference or project document already states, plus short routes to the sources that do. A useful synthesis drawn from code may live here; the code is its evidence, not its owner. `INDEX.md` and `_maps/*.md` are routers.

Before changing anything in the store, also read `.claude/references/knowledge-maintenance.md`. Looking something up needs only this rule.

## Look Up Within a Fixed Budget

1. Read `.claudart/knowledge/INDEX.md`, then at most 2 relevant maps.
2. Pick at most 3 topics. Match names, aliases and triggers with one search over all topic frontmatter, not only the topics those maps list.
3. Read a topic's frontmatter and headings, then the smallest section that answers. Follow at most 2 `related` topics, one hop.

A request with independent parts gets this budget for each part. Treat a `review-needed`, `superseded` or `retired` topic, and anything under `## Point-in-time observations`, as something to verify, not as authority.

If that is not enough, search wider: the sources, the knowledge store, archived tasks and specs, and single JOURNAL lines. Looking up never changes the store.

## What Qualifies

A claim belongs in knowledge when it is:

- **descriptive:** what the project is or how it works, not how an agent should behave;
- **durable:** still useful after the current work, even if its scope is narrow;
- **current:** true now, not a proposal, target or plan;
- **evidenced:** the repository or an authoritative source supports it now.

A solved problem qualifies when it could be met again. Record it under its symptom, with the cause and whether the environment that produced it has been fixed.

When another current source already states the fact, update that source within the authorized work and keep only a route here. Work in progress, proposals and uncertain observations stay in the task, spec or `CONTEXT.md`. Ways of working go to the owning rule or `.claudart/OWNER.md`, as `ai-behavior.md` defines.

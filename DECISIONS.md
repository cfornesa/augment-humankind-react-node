# DECISIONS.md

## 2026-08-29 — Agentic structure and adapted legacy context

The rewrite keeps the existing AGENTS.md, .agents/skills/, and _docs/ workflow
as its operating structure. AGENTS.md received only a repository-context block
and small path clarifications so the existing task/PM/engineer/QA lifecycle
continues to work while active implementation belongs in apps/web and apps/api.

Durable lessons from the former PHP/MySQL application are divided into linked
topic files under .agents/memory/. The old implementation remains in legacy/;
PHP, MySQL, Replit, Django, and provider-specific details are historical unless
separately reviewed as a product contract or migration requirement.

All future implementation sessions use the existing orchestrator workflow:
task selection and PM grooming, one engineer implementation pass, then QA
verification against the acceptance criteria. Every subagent reads the root
AGENTS.md, CONSTRAINTS.md, and the adapted .agents/memory/MEMORY.md index before
acting; legacy/ and unlinked memory topics are not active rewrite guidance.

## Open decisions

- Exact Hostinger plan capabilities and supported Node deployment model.
- Database engine, hosting location, backups, encryption, migrations, and
  operational access.
- React build tool, Node framework/runtime, authentication, API shape, and
  public URL migration strategy.

## Verification boundary

No rewrite runtime, database, external provider, deployment, or public API has
been selected or tested. The next architecture decision must use the exact
Hostinger plan details as evidence.

# DECISIONS.md

## 2026-08-29 — Rewrite discovery phase activated

- The rewrite is local-first and documentation-led. No implementation,
  deployment, database import, or GitHub publication is included in this phase.
- Full preservation means user-facing content and behavior; PHP internals may
  be redesigned in React/Node.
- The copied `.env` is treated as live production access and is forbidden for
  local writes/tests. Development and disposable test databases must be
  separate.
- MySQL is the end-to-end default candidate because it minimizes legacy
  translation and aligns with the intended Hostinger Cloud Startup target.
- Hostinger and architecture claims remain subject to account-specific hPanel
  verification and explicit architecture approval.
- The inherited Django/animation task map was replaced with `_docs/tasks.md`;
  the PM -> engineer -> QA workflow remains authoritative.

## 2026-08-29 — Hostinger deployment verification deferred

- The user confirmed that hPanel accepts environment variables and can create
  MySQL databases, but does not have capacity to provide a complete
  stack-specific deployment inventory.
- This is sufficient to continue local architecture planning. Complete
  Hostinger runtime, process, logs, restart, cron, and static React/API
  validation is deferred until deployment is actually considered.
- The copied PHP `.env` remains live-database access and must not be reused for
  rewrite development or tests. A separate MySQL development/test target is
  still required before database-backed implementation.

## 2026-08-29 — Local stack approved

- The local MVP uses React with Vite and TypeScript in `apps/web/`.
- The local API uses Node.js with Express and TypeScript in `apps/api/`.
- MySQL remains the end-to-end database direction, accessed through `mysql2`;
  no database connection is made until a separate rewrite development target
  exists.
- Server-side sessions, secure cookies, CSRF protection, and same-origin
  deployment are the intended security shape. Exact session storage and OAuth
  provider configuration remain later approval gates.
- Runtime validation uses Zod and baseline security headers use Helmet.
- Migrations are versioned SQL plus a project-owned runner for now; no ORM or
  migration package is introduced before schema review.
- Local integrations use deterministic doubles. Hostinger deployment,
  database import, GitHub publication, and public URL cutover remain deferred.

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
- Rewrite development/test database credentials and isolation details.
- Database schema, backups, encryption, migration contents, and operational
  access.
- Session storage details, OAuth provider configuration, API shape, and public
  URL migration strategy.

## Verification boundary

The local runtime direction is scaffolded and verified with typecheck, API
tests, a production web build, and a live local `npm run dev` smoke test. No
production database target, external provider, deployment, schema, OAuth
configuration, or public API contract has been approved.

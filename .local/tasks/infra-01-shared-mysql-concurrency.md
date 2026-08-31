# INFRA-01 / GitHub #47 — Shared MySQL concurrency and coexistence

Status: complete — QA PASS, issue-scoped commits, and GitHub reconciliation completed.

## Scope

Configure the React/Node API to use the same explicitly selected MySQL backend
as the coexisting PHP application, while keeping concurrent Node workers from
exhausting the shared connection budget.

Dependencies: none. Hostinger-specific capacity evidence, production cutover,
credential rotation, schema changes, and removal of PHP are out of scope.

## Acceptance matrix

1. Explicit shared target: `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and
   `DB_PASS` are documented and forwarded by the normal dev runtime; local
   `LOCAL_DB_*` configuration remains explicit and takes precedence.
2. Bounded pool: each Node process uses configurable `DB_POOL_SIZE`, queued
   acquisition, keepalive, connect timeout, idle timeout, and safe defaults.
3. Aggregate budget: `DB_WORKER_COUNT * DB_POOL_SIZE` is checked against the
   optional `DB_CONNECTION_BUDGET`; concurrent requests are exercised through
   the configured pool.
4. Truthful local behavior: configuration, pool options, database-unavailable
   responses, and concurrent requests are covered without production data;
   destructive integration tests use a disposable target.
5. Documentation/security: shared PHP/React coexistence is distinguished from
   external-provider and deployment gates; credentials are not logged or
   committed.

## Engineer pass

Implementation files are `apps/api/src/config.ts`,
`apps/api/src/database.ts`, `apps/api/src/server.ts`, `scripts/dev.mjs`, and
`scripts/verify-db-concurrency.mjs`, with focused API tests and runtime docs.
No dependency or schema change is required.

## QA pass

Run the full API suite, frontend build, safety/discovery checks, diff check,
local MySQL health verification, the read-only concurrent probe, and the
automated development smoke. Record exact results in the GitHub #47 QA
comment. All five criteria pass. The issue was closed after the implementation
commits and reconciliation gate completed.
Current verification (2026-08-30): `npm run db:concurrency:verify` passed
against local MySQL `local_augment` with 32 concurrent read-only requests,
10 connections used, and `queueLimit: 0`; no writes were performed.

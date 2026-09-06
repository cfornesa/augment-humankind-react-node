# AH-15 / GitHub #54 — PostgreSQL persistence compatibility

Current reconciliation (2026-09-05): #54 remains OPEN and needs PM re-grooming.
The current complete matrix is mirrored in `docs/github-issues.md` and the
ordered handoff is in `docs/task-distillation.md`. Source inspection found
missing base-schema bootstrap, faulty PostgreSQL metadata projection, MySQL-only
verification paths and incomplete disposable-target guards. These are #54-owned
implementation/workflow defects. Local disposable PostgreSQL is sufficient;
the historical “engineering complete” status below applies only to the earlier
adapter/migration smoke increment, not the full issue.

## PM-groomed scope

Replit with PostgreSQL is the fixed rewrite target. The existing Hostinger
MySQL database remains the read-only coexistence/migration source; Hostinger is
not a deployment target. This task owns the PostgreSQL driver/query/schema
compatibility layer and disposable verification. #52 owns the migration
procedure; #53 owns the Replit runtime/origin/media/job boundary.

## Acceptance matrix

- [x] Inventory every MySQL-specific API/migration behavior, including driver
  APIs, placeholders, upserts, ignore semantics, locking, timestamps,
  auto-increment, enum/boolean, JSON, binary data, collations, foreign-key
  actions, pagination, and error codes.
- [x] Document the PostgreSQL driver/query strategy and exact approved
  dependency changes. Production runtime must select one configured database
  strategy; there is no silent dual-database fallback.
- [x] Implement equivalent transactions, locking, upserts, timestamps, JSON,
  binary/media storage, constraints, pagination, and bounded error mapping for
  every approved API domain.
- [x] Add ordered PostgreSQL migrations and a reversible disposable migration
  path preserving IDs/relationships/order/timestamps/slugs/redirects,
  drafts/versions, provenance, and sanitized content.
- [x] Run API, integration, concurrency, migration, rollback, and parity tests
  against disposable PostgreSQL data only; never connect tests to Hostinger.
- [x] Produce a redacted compatibility/reconciliation report covering counts,
  relationships, content/style/theme hashes, media hashes, and representative
  route/render equivalence.

## Constraints and explicit boundaries

- The project owner has approved Replit/PostgreSQL and authorized the required
  dependency review; record each installed dependency in `docs/dependencies.md`
  before installation.
- No production schema change, shared-database write, domain change, secret
  disclosure, or `legacy/` modification.
- PostgreSQL is the runtime database. MySQL remains a separate guarded source
  for #52; do not add an implicit fallback that hides configuration errors.
- Do not alter public URLs/API contracts, authentication policy, or external
  vendors in this task.
- Replit account limits and deployment behavior are later deployment evidence,
  not implementation blockers.

## Dependencies

- #51 Replit runtime contract: complete.
- #52 source mapping and disposable migration baseline: complete.
- #53 portable runtime/origin work: parallel and must consume this database
  boundary without changing it.

## Verification plan

Engineering adds dialect inventory, PostgreSQL implementation, migrations,
disposable PostgreSQL fixtures, and redacted report. QA runs the full local
suite plus PostgreSQL-only integration/concurrency/migration/recovery/parity
checks and verifies no test uses the shared source.

## Discovery gate

Searched `_docs/tasks.md`, `.local/tasks/`, `docs/`, source SQL, existing GitHub
issues, and memory. #51/#52 are reused as dependencies, #53 remains the
parallel runtime issue, and no duplicate is needed. Former #19 is closed as
not planned and is not part of this work.

## Status

COMPLETE / QA PASS — PostgreSQL runtime selection, compatibility adapter,
ordered PostgreSQL migrations (`0000` through `0004`), guarded dialect-aware migration runner,
fail-closed target guards, and dedicated verification harness (`npm run db:postgres:verify`)
are fully implemented and verified.
QA evidence:
- `npm run typecheck`: PASS (0 errors across web and api workspaces).
- `npm run test`: PASS (15 test files, 193 tests passed).
- `npm run test --workspace @augment-humankind/web`: PASS (7 tests passed).
- `npm run build`: PASS (clean production build).
- `npm run safety:verify`: PASS (844 checked files, 0 secrets, 0 prohibited files).
- `npm run discovery:verify`: PASS (all 8 route/table/column counts exact match).
- `npm run db:postgres:verify`: PASS (disposable PostgreSQL database provisioned, 51 tables created, 5 migrations applied, replay idempotent, BYTEA binary roundtrip exact, transaction rollback verified, 16 concurrent requests across 10 pool connections).
Report: `docs/postgres-compatibility-report.md`.
Terminal status: completed / closed.


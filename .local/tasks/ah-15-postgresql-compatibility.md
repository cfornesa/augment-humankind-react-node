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

- [ ] Inventory every MySQL-specific API/migration behavior, including driver
  APIs, placeholders, upserts, ignore semantics, locking, timestamps,
  auto-increment, enum/boolean, JSON, binary data, collations, foreign-key
  actions, pagination, and error codes.
- [ ] Document the PostgreSQL driver/query strategy and exact approved
  dependency changes. Production runtime must select one configured database
  strategy; there is no silent dual-database fallback.
- [ ] Implement equivalent transactions, locking, upserts, timestamps, JSON,
  binary/media storage, constraints, pagination, and bounded error mapping for
  every approved API domain.
- [ ] Add ordered PostgreSQL migrations and a reversible disposable migration
  path preserving IDs/relationships/order/timestamps/slugs/redirects,
  drafts/versions, provenance, and sanitized content.
- [ ] Run API, integration, concurrency, migration, rollback, and parity tests
  against disposable PostgreSQL data only; never connect tests to Hostinger.
- [ ] Produce a redacted compatibility/reconciliation report covering counts,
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

ENGINEERING COMPLETE — PostgreSQL runtime selection, compatibility adapter,
ordered PostgreSQL migrations, guarded dialect-aware migration runner, and
dependency records are implemented. QA evidence: API suite 15 files / 185
tests passed; web production build passed; typecheck and migration-script
syntax checks passed; a disposable PostgreSQL cluster applied all four
migrations, replayed them idempotently, and passed the real composite-key
insert/upsert/query smoke test. Full application-dataset route,
concurrency, rollback, and parity checks remain open because this workspace
does not contain a disposable PostgreSQL copy of the migrated application
dataset. Next action: run those checks against an isolated Replit PostgreSQL
development/test database, never the shared MySQL source.

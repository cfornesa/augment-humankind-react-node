# AH-12 / GitHub #16 — migration reconciliation

## Goal

Provide a repeatable, guarded migration and local parity rehearsal for the
React/Node rewrite while treating the production MySQL database shared by the
existing PHP site as a read-only source during coexistence.

## Acceptance criteria

- [x] Versioned local SQL migrations apply in order, record checksums, and are idempotent.
- [x] An explicit, guarded allowlist refreshes local data transactionally and repeats safely.
- [x] Reconciliation verifies schema, row counts, content, foreign keys, timestamps, slugs, redirects, drafts, versions, provenance, and media hashes.
- [x] The report is auditable and redacted; no credentials or secrets are emitted.
- [x] Source reads are guarded and read-only; local writes are loopback-only and never use a copied production `.env`.

## Out of scope

- Production migration, cutover, deployment, or changes to the shared PHP/MySQL source.
- Ownership/schema decisions tracked by #11 and media attachment behavior tracked by #22.

## Evidence and pending items

- **Status:** COMPLETE
- **Evidence:** `npm run db:migrate:local` was already applied and reran idempotently. The guarded allowlist sync refreshed 41 comparable non-sensitive tables and 3,594 rows with no count mismatches. Read-only reconciliation passed with zero schema, row, content, foreign-key, or media-hash mismatches.
- **Pending verification:** None within this issue's local coexistence boundary.
- **Next action:** GitHub #16 is reconciled and closed as completed; production cutover remains separately approved work.
- **Durable memory link:** `.agents/memory/database-migration-and-local-safety.md`

## Discovery gate

- [x] Searched `_docs/tasks.md`, `.local/tasks/`, and existing GitHub issues for duplicates.
- [x] Reconciled the implementation with GitHub #16.
- [x] No new out-of-scope issue was discovered; remaining boundaries are already tracked by #11, #17, #19, and #22.

## Constraints

- Keep source access read-only and local synchronization explicitly allowlisted.
- Never modify `legacy/` or run writes against the production MySQL database.
- Use bounded binary writes and preserve source timestamps and JSON semantics.

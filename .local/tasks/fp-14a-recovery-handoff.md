# FP-14a / GitHub #35 — migration recovery handoff

Local recovery tooling is guarded and repeatable. `npm run db:recovery:verify`
passed on `local_augment_test`, covering rollback, restore, interrupted-import
resume, and idempotence with connection-scoped cleanup. Local database
identity verification passed for `local_augment`.

The remaining acceptance item is the complete 49-table/590-column
relationship, ownership, timestamp, slug, redirect, draft, version,
provenance, soft-delete, and media-hash reconciliation report. That work is
read-only migration evidence and remains open under the parent migration task.

The new `npm run db:reconcile:local` verifier was run with guarded read-only
source access. It confirmed 49 source tables, 43 local tables, 41 comparable
non-secret tables with zero normalized schema mismatches, and zero binary-media
hash mismatches. Content row counts match; the only remaining row delta is
`audit_log_events` (source 2,402 versus local 2,299), attributable to the
operational history snapshot and retained as an explicit mismatch. The new
`npm run db:sync:local` command can refresh only an explicitly named table
allowlist in a loopback local target; wildcard/bulk synchronization is refused.

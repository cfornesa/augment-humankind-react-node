# FP-14a / GitHub #35 — migration recovery handoff

Local recovery tooling is guarded and repeatable. `npm run db:recovery:verify`
passed on `local_augment_test`, covering rollback, restore, interrupted-import
resume, and idempotence with connection-scoped cleanup. Local database
identity verification passed for `local_augment`.

The remaining acceptance item is the complete 49-table/590-column
relationship, ownership, timestamp, slug, redirect, draft, version,
provenance, soft-delete, and media-hash reconciliation report. That work is
read-only migration evidence and remains open under the parent migration task.

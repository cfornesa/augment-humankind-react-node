# AH-14 / #52 migration rehearsal report

Date: 2026-09-01
Status: engineering evidence — QA pending

This redacted local report contains no credentials, connection strings, row
values, email addresses, tokens, or binary payloads.

## Target and safety

- Source: existing Hostinger MySQL used by the current PHP application; source
  access was guarded and read-only.
- Target: separate loopback disposable local parity database. This rehearses
  the approved Replit PostgreSQL destination; PostgreSQL schema and query
  compatibility remain #54 scope.
- Three initial mismatches were refreshed through the explicit allowlist
  `audit_log_events,navigation_items,users`. The source remained read-only and
  the local write reported 3 tables / 2,518 rows with no write-time count
  mismatch.
- Verification excluded provider accounts/connections/apps, verification
  tokens, AI keys/settings, syndication credentials, and other authentication
  material. The local session table is rewrite-owned test state.

## Reconciliation result

Command: `READ_ONLY_LIVE_DB_CONFIRM=YES LOCAL_DB_RECONCILE_CONFIRM=YES npm run
db:reconcile:local`

Result: `ok: true`, read-only reconciliation.

- Comparable tables: 41
- Missing tables: 0
- Schema mismatches: 0
- Row-count mismatches: 0
- Content-digest mismatches: 0
- Foreign-key mismatches: 0
- Media byte-hash mismatches: 0
- Media byte counts and SHA-256 digests matched for `media_assets`,
  `media_files`, `profile_photo_assets`, and `site_assets`.

## Recovery and repeatability result

Command: `LOCAL_DB_RECOVERY_CONFIRM=YES npm run db:recovery:verify`

Result: `ok: true` against the disposable local `_test` database. Transaction
rollback, temporary backup/restore, interrupted-batch rollback and resume, and
idempotent replay all passed. Temporary verification tables were connection
scoped and cleaned automatically.

## Go/no-go disposition

The local source-read, explicit-allowlist sync, reconciliation, and recovery
procedure is suitable as the safety baseline for the PostgreSQL rehearsal. It
is not production cutover approval. After #54 supplies the PostgreSQL
target/schema, #52 must repeat the mapping and hash checks against disposable
PostgreSQL data. Production import, domain cutover, and shared-source writes
remain out of scope.

# Production PostgreSQL availability and parity

The deployed service can report API liveness while its PostgreSQL data path or
retained content is unavailable. On 2026-09-06, an authorized republish first
showed `/health/database` as `connection_failed`; a later republish restored
database readiness and all required routes to HTTP 200, but the redacted smoke
classified the public dataset as `empty_content`. Treat process liveness,
database readiness, and required public-content availability as separate release
checks.

The legacy MySQL database remains the authoritative source for all retained
data and behavior. A PostgreSQL schema bootstrap or synthetic harness does not
prove production data parity: source-to-target export/import, sanitized-domain
mapping, reconciliation hashes/counts, media verification, recovery, and
representative workflows must run against a disposable PostgreSQL target before
an approved production cutover. The verified rehearsal used a private,
mode-0600 source export and loopback disposable PostgreSQL; reports contain
metadata and hashes only, never credentials or raw rows.

The active rewrite runtime uses PostgreSQL. MySQL source credentials are
operator-only inputs for guarded read-only export and must not be persisted in
the application runtime or task evidence. Rewrite-local tables are not legacy
source data. Source columns with retired secrets/tokens are nulled during
export, malformed JSON fails closed, and legacy identifiers without source
foreign keys must remain explicitly documented transformations rather than
invented target relationships.

Liveness and database readiness do not prove retained public content exists.
The published smoke can therefore remain a release blocker with
`empty_content` even when `/health/database` and public API routes return 200.
After explicit approval, the retained-content cutover used PITR plus a local
mode-0600 custom-format backup, a single transaction, and redacted full-table
reconciliation. Target-only schema drift was repaired only when separately
approved and only for named constraints; nullable self-references were staged
and repaired without dropping their constraints. The post-cutover smoke must
pass before declaring the issue complete. Never store credentials, raw rows, or
connection strings in evidence.

Linked tasks/issues: production PostgreSQL availability, MySQL-to-PostgreSQL
data parity, and production-safe parity observability (created 2026-09-06).

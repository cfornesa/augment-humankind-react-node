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
an approved production cutover.

Linked tasks/issues: production PostgreSQL availability, MySQL-to-PostgreSQL
data parity, and production-safe parity observability (created 2026-09-06).

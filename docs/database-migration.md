# Database Isolation and Migration Plan

## Safety boundary

The copied target `.env` is treated as live production access because it was
copied from the PHP application. It must not be loaded by local development,
tests, migration experiments, or imports. Do not print, inspect, commit, or
package its secret values.

The rewrite requires two separately named MySQL targets: a persistent rewrite
development database and a disposable test database. Their credentials must
be supplied through separate local environment files or secret storage after
explicit approval. No database is created during this documentation phase.

## Controlled migration sequence

1. Measure source database size and record the measurement without exposing
   credentials.
2. Perform a read-only export from the legacy database using a dedicated
   least-privilege account.
3. Record an export checksum, timestamp, schema version, and provenance.
4. Import into the isolated rewrite-development database.
5. Load a sanitized fixture or disposable copy into the test database.
6. Verify row counts, foreign keys, ownership, timestamps, slugs, redirects,
   drafts, version history, provenance, and media byte hashes.
7. Repeat the import to prove idempotency or document intentional reset steps.

Identity and content should be preserved for parity, but session material,
password-reset tokens, OAuth access/refresh tokens, provider secrets, and
other credentials must be scrubbed or invalidated in non-production copies.
That is a safety transformation, not an accidental loss of user content.

## Mapping topics requiring review

- `LONGBLOB` media: preserve initially for fidelity, then evaluate filesystem
  or object storage only after Hostinger limits and backup behavior are known.
- JSON-like fields: preserve meaning with validated JSON columns or text only
  after inspecting actual values and query requirements.
- Slugs and redirects: preserve current slugs and redirect history; never
  silently reuse a changed public URL.
- Soft deletes, drafts, and version history: retain state and timestamps.
- Feature flags: preserve parent/child semantics and existing-content rules.
- Scheduled jobs and audit/rate-limit records: migrate only what is needed for
  safe behavior and document any deliberate retention boundary.

## Required migration test evidence

The eventual migration suite must cover repeatability, foreign-key integrity,
media fidelity, ownership, drafts, redirects, provenance, invalidated secrets,
and rollback/restore. Production export/import is a later, separately approved
operation.

# FP-05a / GitHub #23 — shared magic-link rate-limit increment

## Scope

This increment closes the local multi-worker rate-limit gap in the magic-link
account lifecycle. Existing hashed, expiring, single-use verification tokens,
member/admin context checks, session creation, and admin-email allowlisting
remain unchanged.

## Implementation

- Added the project-owned `rewrite_rate_limits` MySQL table in migration
  `0002-shared-rate-limits.sql`.
- Added a transaction-backed repository operation that seeds the keyed row,
  locks it with `SELECT ... FOR UPDATE`, shares request windows across Node
  workers, and returns bounded retry information without race-prone
  increment-then-select decisions.
- Magic-link requests use the shared limiter when the repository is available;
  deterministic in-memory fallback remains for isolated test doubles.
- Applied the migration only to local database `local_augment`.

## Verification

- Focused repository tests: 42 passed.
- Full API suite: 168 passed, 7 expected skips.
- Local DB migration: applied successfully; no production target used.
- Concurrent local DB probe: 32 requests, 10 pooled connections, queue limit 0,
  read-only verification passed.
- `npm run db:rate-limit:verify`: 12 concurrent requests produced exactly 5
  allowed and 7 limited results; the unique verification row was cleaned up.
- Typecheck, diff validation, and repository safety verification passed.

## Completion

The local issue acceptance boundary is complete. SMTP/provider delivery and
account-specific deployment evidence remain separate work under FP-08a/#29
and the release gates; live SMTP is explicitly out of scope for #23. GitHub
issue #23 was closed as COMPLETED after QA evidence and remote verification.

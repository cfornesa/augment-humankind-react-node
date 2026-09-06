# AH-15 / GitHub #54 PostgreSQL Persistence Compatibility Report

Date: 2026-09-05
Status: Implementation and QA complete; ready for handoff

This redacted report contains no credentials, connection strings, row values, email addresses, tokens, or binary payloads.

## Scope and Architecture

- **Primary Architecture**: Replit with PostgreSQL (`pg` 8.23.0) and project-owned schema migrations.
- **Legacy Boundary**: Hostinger MySQL remains read-only coexistence reference. No production MySQL writes or test executions against shared database infrastructure.
- **Target Selection**: Explicit environment selection via `DATABASE_URL` (accepting `postgres://` or `postgresql://`) or `DB_DIALECT=postgres`. No silent fallback.

## Implementation Deliverables

1. **PostgreSQL Base Application Schema** (`apps/api/migrations/postgres/0000-application-schema.sql`):
   - Created full 49-table mapped base schema with PostgreSQL data types, foreign keys, cascades, and indexes.
   - 100% column parity verified against `docs/source-column-inventory.md` (49 tables, 590 columns).
   - Adapted MySQL storage conventions:
     - `LONGBLOB` -> `BYTEA`
     - `JSON` -> `JSONB`
     - `TINYINT(1)` -> `SMALLINT DEFAULT 1/0` (seamlessly accepting integer parameters from Node clients)
     - `AUTO_INCREMENT PRIMARY KEY` -> `SERIAL PRIMARY KEY`
     - `DATETIME(3)` -> `TIMESTAMP(3)`
   - Ordered migrations: `0000` (base application schema), `0001` (migration history), `0002` (shared rate limits), `0003` (local auth sessions), `0004` (media file ownership).

2. **Driver and Metadata Compatibility** (`apps/api/src/postgres-compat.ts`):
   - Quoted aliases in `metadataQuery`: `SELECT column_name AS "Field", data_type AS "Type", is_nullable AS "Null", ... FROM information_schema.columns` to preserve exact camel/title case expected by repository models.
   - Quoted `AS "Tables_in_database"` in table existence checks.
   - Expanded `tablesWithoutNumericId`: added `rewrite_rate_limits`, `rewrite_schema_migrations`, `sessions`, `site_theme_code`, `verification_tokens` so `withReturning` does not append invalid `RETURNING id` to tables with composite or non-numeric keys.
   - Preserved error code mapping (`23505` -> `ER_DUP_ENTRY`, `23503` -> `ER_NO_REFERENCED_ROW_2`, `40001` -> `ER_LOCK_DEADLOCK`).

3. **Guarded Migration Runner** (`scripts/migrate-database.mjs`):
   - Fail-closed target guards: rejects `NODE_ENV=production`, refuses shared Hostinger hosts, restricts MySQL to loopback, requires `POSTGRES_MIGRATION_CONFIRM=YES` and `POSTGRES_DISPOSABLE_CONFIRM=YES` for non-local/unrecognized databases.
   - Dialect directory resolution with fallback for MySQL.

4. **Dedicated Verification Harness** (`scripts/verify-postgres-harness.mjs`, `npm run db:postgres:verify`):
   - Provisions fresh disposable PostgreSQL test database.
   - Executes ordered migrations and verifies checksum tracking in `rewrite_schema_migrations`.
   - Replays migrations to prove idempotency.
   - Verifies all tables exist, introspects columns via metadata queries.
   - Tests real API writes/reads: user creation, rate limit upserts, binary BYTEA storage and byte-for-byte roundtrip, theme code composite upserts, transaction rollback.
   - Runs concurrent queries through bounded pool (`pg_sleep` and `pg_backend_pid`).
   - Cleans up fixtures and drops disposable test database.

## Verification Evidence

- `npm run typecheck`: PASS (0 errors across web and api workspaces).
- `npm run test`: PASS (15 test files, 193 tests passed).
- `npm run test --workspace @augment-humankind/web`: PASS (7 tests passed).
- `npm run build`: PASS (clean production build).
- `npm run safety:verify`: PASS (844 checked files, 0 secrets, 0 prohibited files).
- `npm run discovery:verify`: PASS (all 8 route/table/column counts exact match).
- `npm run db:postgres:verify`: PASS (all 51 tables, 5 migrations, replay idempotent, BYTEA roundtrip exact, transaction rollback verified, 16 concurrent requests across 10 pool connections).

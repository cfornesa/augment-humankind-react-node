# Database Isolation and Migration Plan

## Active backend runtime

The active Node API uses PostgreSQL through `pg` and only `DATABASE_URL`
(`postgresql://` or `postgres://`). This supersedes earlier active-runtime
MySQL coexistence guidance, which remains source-parity history only. Active
SQL migrations are PostgreSQL migrations. Run
`DATABASE_MIGRATION_CONFIRM=YES npm run db:migrate:local` only for a
non-production target; the command always refuses production and API startup
never runs migrations.

## Safety boundary

The rewrite must support every database-backed function currently possible in
the PHP application. The MySQL database currently used by PHP remains the
authoritative read-only parity source, while PostgreSQL is the active
React/Node runtime target. Source credentials remain in ignored
environment/configuration storage and must never be printed, committed, or
packaged. Automated destructive tests, fixture cleanup, and migration
experiments must target a disposable PostgreSQL database.

The rewrite may inspect the existing database to reconcile the complete schema,
relationships, records, media, and behavior. A separate test target remains
required for write, migration, rollback, and destructive failure-path
verification.

The preferred isolated target is a non-production PostgreSQL database supplied
through `DATABASE_URL`. `.env.example` is the tracked template; working values
belong in an ignored file such as `.env.local` or in managed environment
secrets. Existing MySQL reset/import utilities are source-parity tooling and
must not be pointed at the active PostgreSQL runtime.

## Controlled migration sequence

The rewrite-owned local migration runner is `npm run db:migrate:local`. It
loads only `DATABASE_URL`, requires `DATABASE_MIGRATION_CONFIRM=YES`, records
each applied SQL file and SHA-256 checksum in
`rewrite_schema_migrations`, and rolls back a migration when its SQL fails.
Re-running the command is idempotent and refuses an edited checksum. The runner
always refuses when `NODE_ENV=production`.

If a Replit development database has an older checksum recorded for the
idempotent `0002-shared-rate-limits.sql` migration, the normal fail-closed
check will stop before later migrations. After confirming the Shell is using
the Replit development `DATABASE_URL`, an operator may reconcile only that
named metadata row with both
`POSTGRES_MIGRATION_CHECKSUM_REPAIR=0002-shared-rate-limits.sql` and
`POSTGRES_MIGRATION_CHECKSUM_REPAIR_CONFIRM=YES`. The runner rejects every
other checksum repair; it never edits the historical SQL or drops migration
history.

If more than one historical checksum is stale, the publish repair can be run
without traversing those old entries by setting
`POSTGRES_MIGRATION_ONLY=0005-remove-invalid-version-uniqueness.sql,0006-remove-invalid-ai-personas-fk.sql`
and `POSTGRES_MIGRATION_ONLY_CONFIRM=YES`. This allowlist accepts only the
idempotent, non-destructive publish repair migrations; it does not reconcile or
rewrite any older migration metadata.

The ordered PostgreSQL suite starts with
`apps/api/migrations/0000-baseline-schema.sql`. The baseline creates the 48
source-derived application tables other than `sessions`; `0001` and `0002`
create rewrite-owned migration/rate-limit tables, `0003` creates fresh local
sessions after `users` exists, and `0004` adds nullable native-upload ownership
after both `media_files` and `users` exist. The baseline is schema-only: source
rows, identity-sequence reconciliation after import, secret invalidation, and
other live-data transformations remain separate controlled work.

1. Measure source database size and record the measurement without exposing
   credentials. The guarded metadata audit is recorded in
   `docs/live-db-readonly-audit.md`; its current schema has 49 tables, 590
   columns, and 40 foreign-key columns.
2. Perform a read-only export from the legacy database using the guarded
   `READ_ONLY_LIVE_DB_CONFIRM=YES npm run db:export:live` procedure. The
   current implementation uses the installed `mysql2` driver because the
   source server requires an authentication plugin unavailable to the local
   Homebrew `mysqldump` client.
3. Exclude session, verification-token, OAuth, platform-token, AI-key, and
   syndication-credential tables from local copies; record an export checksum,
   timestamp, schema version, and provenance.
4. Translate and import only into the isolated PostgreSQL rewrite-development
   database.
   `LOCAL_DB_SYNC_CONFIRM=YES LOCAL_DB_SYNC_TABLES=audit_log_events npm run
   db:sync:local` performs an explicitly allowlisted refresh transactionally
   from the guarded read-only source. Credential/session tables, wildcard
   selection, non-loopback targets, and same-named source/target databases are
   refused. Binary columns are written in bounded chunks to respect the local
   server's packet limit, while each chunk explicitly preserves the source
   `updated_at` value. Driver-returned JSON objects are serialized as JSON
   strings before insert so JSON validation constraints remain intact.
5. Reset the disposable PostgreSQL test database using reviewed,
   PostgreSQL-specific tooling before running destructive integration tests.
6. Verify row counts, foreign keys, ownership, timestamps, slugs, redirects,
   drafts, version history, provenance, and media byte hashes.
7. Repeat the import to prove idempotency or document intentional reset steps.

The existing `npm run db:test:reset` command is retained only for historical
MySQL source-parity verification. It is not an active PostgreSQL reset command
and must not be used against `DATABASE_URL`.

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

## Current source schema domains

The migration work must reconcile the base `schema.sql`, the platform
assimilation migration, the dated migrations, and setup helper SQL. The
identified tables are:

- Identity: `users`, `accounts`, `sessions`, `verification_tokens`,
  `admin_identities`.
- Site/CMS: `site_settings`, `site_assets`, `site_theme_code`,
  `site_theme_snapshots`, `pages`, `page_sections`, `page_slug_redirects`,
  `navigation_items`.
- Blog/feeds: `posts`, `post_sections`, `categories`, `post_categories`,
  `feed_sources`, `feed_items_seen`, `feed_import_items`, `comments`,
  `reactions`, `post_syndications`.
- Media: `media_files`, `media_assets`, `profile_photo_assets`.
- Local rewrite migration `0004-media-file-ownership.sql` adds nullable
  `media_files.owner_user_id` with an index and `users` foreign key. New native
  uploads populate it; legacy/imported rows remain `NULL` until an explicitly
  reviewed ownership backfill is approved.
- Portfolio: `exhibits`, `exhibit_media_items`, `exhibit_categories`,
  `collections`, `collection_exhibits`.
- Art platform: `art_pieces`, `art_piece_versions`,
  `art_piece_version_media_refs`, `platform_collections`,
  `platform_collection_items`, `platform_migration_map`,
  `art_piece_starter_templates`.
- AI/integrations: `user_ai_vendor_settings`, `user_ai_vendor_keys`,
  `ai_personas`, `platform_connections`, `platform_oauth_apps`.
- Operations/forms: `request_rate_limits`, `audit_log_events`, `forms`,
  `form_fields`, `newsletter_subscribers`.

`art_piece_versions.version_number` is intentionally not unique, either
globally or per `art_piece_id`. Retained source history contains duplicate
`(art_piece_id, version_number)` groups, so schema tooling must not propose a
uniqueness constraint or data deletion to make the retained history conform.
The value is historical metadata; the row ID and provenance fields identify a
version record.

This is a mapping index, not a replacement schema. Before any rewrite schema
is designed, each table and column must be marked preserve, transform,
sanitize, replace, or retire, with foreign-key and data-volume evidence.

## Source-of-truth layers

The legacy setup mechanism currently applies the frozen `schema.sql`, then the
platform assimilation migration, then probe-guarded setup steps and helper SQL
for later changes. The repository also contains dated records under both
`migrations/` and `docs/migrations/`. These layers must be reconciled in the
same order used by `legacy/scripts/setup-database.php`; reading only the
dated files can miss tables or compatibility backfills implemented in the
setup manifest.

The rewrite migration plan must preserve the provenance of each imported value:
source artifact, source table/column, transformation, sanitization rule,
target table/column, and verification query. This is especially important for
platform-source IDs, legacy usernames, slugs, media blobs, generated code,
OAuth/provider records, and version history.

## Ordered setup-manifest reconciliation

The following index reconciles the source table domains above with the ordered
steps in `legacy/scripts/setup-database.php`. It is a source mapping, not
permission to execute the legacy setup script or connect to its database.
Column-level transformations remain an explicit migration gate.

| Source setup order | Setup step | Mapped domains |
|---:|---|---|
| 1 | `schema.sql` | Admin identities, media, blog categories, exhibits, collections, pages, sections, navigation |
| 2 | `2026-06-14-platform-assimilation` | Users, accounts, sessions, tokens, feeds, posts, comments, reactions, settings, media assets, AI settings, connections, art pieces, versions, collections |
| 3–6 | Comments polymorphic; admin IA/canonical origin; AI personas; operational hardening | Comments/reactions; admin identity; AI personas; rate limits/audit events |
| 7–11 | Media draft confirm; portfolio status; version AI attribution/generation mode/sonic params | Media, exhibits/collections, art-piece versions and provenance |
| 12–18 | Camera overlay, camera placement, camera controls, version media refs, auth providers, sonic cleanup, exhibit media kind | Art-piece runtime metadata, media refs, provider identities, exhibit media |
| 19–24 | Version draft attempts; site CSS/theme columns; theme snapshots/code; post sections; portfolio taxonomy/order | Version attempts, site/theme, post sections, art-piece taxonomy/order |
| 25–29 | System-page identity; page description/meta; forms and starter templates; search indexes | Redirects, page metadata, forms, newsletter subscribers, starter templates, search |

The source mapping is complete at the setup-step/domain level. Before AH-12,
the engineer must review the conservative column-level dispositions in
`docs/source-column-inventory.md` against the approved target schema and
disposable fixtures, then attach the resulting queries and evidence to AH-12.

## Required migration test evidence

The eventual migration suite must cover repeatability, foreign-key integrity,
media fidelity, ownership, drafts, redirects, provenance, invalidated secrets,
and rollback/restore. Production export/import is a later, separately approved
operation.

## Repository audit

The target repository currently contains source SQL, migration records, seed
SQL, and setup helpers under `legacy/`, but no database dump/archive intended
for import. Treat every SQL file as reference until its order and target are
confirmed. The copied root `.env` exists locally but is ignored and untracked;
it must never be included in a dump, archive, build context, or migration
artifact. The guarded live read-only metadata audit and export have been run.
The sanitized export was imported only into the local rewrite target; no live
import, migration, or write was performed.

The disposable restore path was re-run twice on 2026-08-29: both resets
recreated 41 tables in `local_augment_test`, and the rollback-scoped blog,
CMS, and media integration suites passed (4 tests). This is repeatability
evidence for the local target only; it is not production cutover evidence.

Local test-database backups report a SHA-256 digest. A restore may be pinned
to an independently recorded digest with `LOCAL_DB_BACKUP_SHA256`; a mismatch
is rejected before any restore statements run. Both commands remain restricted
to the explicitly named local `_test` database and loopback database hosts.
Reset and recovery verification use the same loopback guard, so setting local
environment variable names to a remote or production host cannot authorize a
write.

The guarded recovery verifier also simulates an interrupted import batch with a
unique source key: the batch is rolled back, replayed, and replayed again with
no duplicate rows. Its `idempotentImport: passed` result is local disposable
database evidence only; it does not replace the eventual full 49-table import
and reconciliation rehearsal.

The full guarded local parity rehearsal was completed on 2026-08-31. An
explicit allowlist refreshed 41 non-sensitive comparable tables from the
read-only source into `local_augment`, totaling 3,594 rows, and reported no
row-count mismatches. The follow-up reconciliation reported zero missing or
unexpected tables, zero normalized schema differences, zero row differences,
zero content-digest differences, zero foreign-key differences, and zero media
byte-hash differences. The local-only `rewrite_schema_migrations` and
`rewrite_rate_limits` tables are expected rewrite-owned additions.

The local-only `sessions` table is now also created by the ordered
`0003-local-auth-sessions.sql` migration. It matches the existing legacy
session shape and is required by the Node authentication repository; the
excluded source session rows remain intentionally unsynchronized.

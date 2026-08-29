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
artifact.

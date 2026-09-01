# MySQL-to-Replit PostgreSQL mapping matrix

Status: AH-14/#52 engineering baseline; physical PostgreSQL schema and query
compatibility remain AH-15/#54 scope.

The source is the existing Hostinger MySQL database used by the PHP
application. The destination is a separate Replit PostgreSQL database. The
source is read-only during every rehearsal; no in-place rewrite connection or
production cutover is part of #52.

## Domain mapping

| Domain | Source tables | PostgreSQL target treatment | Required checks |
|---|---|---|---|
| Identity and admin | `users`, `admin_identities` | Preserve approved identity/profile/role fields and IDs where safe; transform foreign keys only when IDs are remapped | Counts, ownership, role/status, timestamps, authenticated/admin workflows |
| Sessions and verification | `sessions`, `verification_tokens` | Exclude from disposable imports or invalidate; never copy active authentication material | Exclusion report, no secret/token values in export |
| Site configuration | `site_settings`, `site_assets` | Preserve settings/assets; sanitize values classified as executable or secret-bearing | Key/value comparison, rendered shell/theme checks |
| Themes and generated code | `site_theme_code`, `site_theme_snapshots` | Preserve approved active/snapshot state; sanitize executable payloads according to the security boundary | Hashes, active snapshot, CSP/security checks |
| Pages and sections | `pages`, `page_sections` | Preserve content, status, ordering, system identity, form links, metadata, and timestamps; transform IDs | Row/content hashes, route rendering, draft/publish state |
| Navigation and redirects | `navigation_items`, `page_slug_redirects` | Preserve order, visibility, targets, slugs, and redirect history; transform page IDs | Ordering, canonical URLs, redirect status checks |
| Blog and taxonomy | `posts`, `post_sections`, `categories`, `post_categories` | Preserve posts, sections, category relationships, publication fields, and slugs; transform IDs | Counts, relationship/orphan checks, feed and route rendering |
| Comments and reactions | `comments`, `reactions` | Preserve approved moderation/content records with sanitized content and remapped owners/targets | Counts, ownership, moderation state, authenticated workflows |
| Feed ingestion | `feed_sources`, `feed_items_seen`, `feed_import_items` | Preserve operational history needed for idempotence; sanitize remote/raw payload fields | Unique keys, source links, repeat-import behavior |
| Native and migrated media | `media_files`, `media_assets`, `profile_photo_assets` | Preserve bytes, metadata, status, ownership, and references in durable PostgreSQL/object storage; do not rely on published filesystem | Byte size/hash, MIME/type, authorized delivery, reference integrity |
| Portfolio | `exhibits`, `exhibit_categories`, `exhibit_media_items`, `collections`, `collection_exhibits` | Preserve status, ordering, descriptions, media references, and taxonomy; transform IDs | Counts, ordering, route rendering, media hashes |
| Artwork and versions | `art_pieces`, `art_piece_versions`, `art_piece_version_media_refs` | Preserve version/provenance/history and media links; sanitize executable/provider payloads; transform IDs | Version order/current pointers, provenance, media refs, rendering |
| Platform collections | `platform_collections`, `platform_collection_items`, `platform_migration_map`, `art_piece_categories` | Preserve source IDs and relationships in explicit mapping tables; transform internal IDs while retaining provenance | Composite-key uniqueness, foreign keys, source-ID reconciliation |
| Starter templates and forms | `art_piece_starter_templates`, `forms`, `form_fields` | Preserve active templates and form structure; sanitize executable/secret-bearing fields | Counts, field order, protected admin workflows |
| Newsletter records | `newsletter_subscribers` | Preserve consent and provenance fields; apply approved privacy/secret sanitization | Counts, consent values, form/page links |
| Audit and rate limits | `audit_log_events`, `request_rate_limits` | Preserve audit history where approved; do not import transient rate-limit state unless explicitly required | Counts, actor/subject linkage, no secret metadata |
| Provider credentials | `accounts`, `platform_connections`, `platform_oauth_apps`, `user_ai_vendor_keys`, `user_ai_vendor_settings`, `post_syndications` | Exclude or invalidate credentials/tokens/keys in rehearsal copies; re-provision through Replit Secrets and approved flows | Exclusion report, secret scan, no credential material |

## Repeatable rehearsal

1. Inspect the source with the guarded read-only schema/export commands and
   record schema version, row counts, and export checksum without logging
   credentials.
2. Apply the ordered PostgreSQL target migrations from #54 to a disposable
   target. The target is separate from the source and may be reset freely.
3. Import only the explicit allowlist after applying the disposition above.
   Preserve primary keys when possible; write an old-to-new ID map for every
   transformed foreign key and retain source identifiers as provenance.
4. Import media in bounded chunks, calculate source/target SHA-256 digests, and
   verify durable storage before enabling delivery.
5. Re-run the import with the same source/export checksum. It must produce no
   duplicates and must either converge idempotently or fail with a clear
   checksum/version conflict.
6. Run row-count, foreign-key/orphan, content/media hash, style/theme, route,
   redirect, rendering, and representative authenticated/admin checks.
7. Create a disposable backup, simulate an interrupted batch, restore, and
   repeat the batch. Record rollback/restore and idempotence results in a
   redacted report.

The existing local MySQL rehearsal machinery provides the guarded source read,
explicit table allowlist, transactional local sync, binary chunking, row/hash
reconciliation, and rollback/idempotence probes. It is evidence for procedure
safety and source fidelity; #54 must add the PostgreSQL adapter and #52 must
repeat the same checks against the PostgreSQL target.

## Cutover checklist (later gate)

- Freeze approved writes and record the freeze timestamp.
- Take and independently verify a source backup/export checksum.
- Run the final allowlisted import and complete all reconciliation checks.
- Record the target migration version and redacted go/no-go report.
- Switch only the approved runtime configuration; do not change public URLs
  without a separate approval.
- Verify anonymous, authenticated, admin, media, feeds, redirects, scheduled
  publication, and audit paths.
- Roll back application version or restore database only according to the
  separate rollback plan; never silently reverse user data.

Production import, domain cutover, and writes to the shared source remain out
of scope.

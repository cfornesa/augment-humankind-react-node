# Legacy Application Inventory

Status: baseline discovery record. Source of truth: the former PHP/MySQL
application under `legacy/`. This document records observable surfaces to
preserve while the implementation is rewritten.

## Public routes and delivery surfaces

- Site shell: `/`, `/services`, `/notes`, `/contact`.
- Blog: `/blog`, `/blog/posts/{id}`, `/blog/category/{slug}`.
- Feeds: RSS/Atom and JSON feed surfaces, including category-aware feeds.
- Media: `/media/{id}` and `/image/{id}`.
- Artwork: `/pieces`, `/pieces/{id}`, `/pieces/{id}/download`.
- Collections: `/collections`, `/collections/{slug}`,
  `/collections/{slug}/download`.
- Embeds: `/embed/posts/{id}`, `/embed/pieces/{id}`,
  `/embed/pieces/{id}/data`.
- Authentication and profiles: `/user/login`, `/user/logout`, provider start
  routes, `/user/settings`, `/user/{username}`, and provider/email callbacks.
- Admin: `/admin`, `/admin/login`, and the page, post, media, piece, exhibit,
  platform-collection, connection, and feature-management surfaces.

Exact parameter behavior, response headers, status codes, and redirect targets
must be verified route-by-route before cutover. No route is deleted as part of
discovery.

The current router contains 323 route declarations. The route capture must
retain method, path pattern, controller behavior, feature gate, status code,
redirect target, authentication requirement, and content type. This count is
a source snapshot, not a promise that every route should become a separate
React screen or public Node endpoint.

## API surfaces

The legacy router exposes site, navigation, pages, feeds, posts, categories,
slug lookup, art pieces, collections, media assets/media, profile photos, and
runtimes under `/api/`. Cron-triggered endpoints publish due posts and refresh
feeds. Authentication callbacks and admin actions are separate protected
surfaces. These become explicit API contracts only after the architecture gate.

Known contract details are summarized in
`docs/api-compatibility-baseline.md`; the full local source remains
`legacy/docs/api.md`.

## Roles and protected behavior

The inventory includes anonymous visitors, authenticated users, content
authors/editors, and administrators. Preserve ownership checks, protected
admin actions, system-page protections, drafts, version/provenance records,
and feature-gated creation behavior. Exact role grants are a migration
verification item, not an assumption.

## Content and data domains

- Site settings, pages, sections, navigation, and slug redirects.
- Posts, categories, comments, reactions, feeds, search indexes, and
  syndication records.
- Media metadata and `LONGBLOB` media data, profile photos, and generated
  assets.
- Artwork, art-piece versions, starter templates, exhibits, exhibit media,
  collections, collection membership, and export data.
- Forms, newsletter subscribers, AI personas, provider configurations,
  request rate limits, audit logs, and platform migration records.

The complete table and column mapping belongs in `docs/database-migration.md`
and must be generated from the current schema and migrations before import.

The current source artifacts identify these table domains: users, accounts,
sessions, verification tokens, admin identities, site settings/assets/theme
code/theme snapshots, pages/sections/slug redirects/navigation, posts/post
sections/categories, feed sources/items/import records, comments/reactions,
media files/assets/profile photos, forms/fields/newsletter subscribers,
exhibits/media/categories/collections, art pieces/versions/version media refs,
platform collections/items/migration map, AI vendor settings/keys/personas,
platform connections/OAuth apps/syndications, rate limits, and audit events.
The authoritative final list must be reconciled against the ordered setup
manifest, not inferred from one SQL file.

## Feature flags

The legacy registry includes pieces, platform collections, media models,
immersive hand navigation, audio, exhibits, exhibit collections, blog, AI,
AI artwork modes, AI theme generation, AI alt text, AI editor, and AI text
generation groups. Parent flags constrain child flags; disabling a feature
blocks new content while preserving existing content for editing/deletion.

## Scheduled and external behavior

- Every 30 minutes, scheduled jobs refresh feeds and publish due posts.
- Syndication is human-initiated; it must not become an automatic side effect.
- Camera and microphone behavior is permission-gated and must have truthful
  fallback states.
- AI/provider failures, rate limits, retries, and auditability are observable
  behavior and require explicit tests.

## Algorithm and test catalog

Rewrite-facing algorithm domains are: provider clients; artwork generation and
ordering; blog publishing; collections; comments/reactions; content
management; presentation/theme runtime; immersive exhibits; movement
sonification; platform utilities; security/infrastructure; search; AI theme
generation; and syndication. The source PHP/JavaScript algorithm catalog and
tests are reference specifications, not implementation dependencies. The
source catalog contains 14 algorithm specifications and the source test
directory contains 17 test files.

## Discovery gaps

Still required before implementation: complete route/status/redirect capture,
current production database size, column-level schema mapping, ordered setup
manifest reconciliation, account-specific Hostinger limits, provider/OAuth
inventory, and browser evidence for immersive and media permission states.

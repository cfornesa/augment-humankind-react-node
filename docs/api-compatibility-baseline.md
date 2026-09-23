# API Compatibility Baseline

This is a rewrite-facing summary of the legacy `docs/api.md`. It records
observable contracts that must be verified before replacing the PHP handlers.
It is not permission to expose every internal handler as a new public API.

## Active database compatibility

The public API contract is database-neutral. The active Node API uses
PostgreSQL via `DATABASE_URL`; its internal compatibility adapter preserves
the repository's mysql2-style `[rowsOrMetadata, fields]` result shape, insert
IDs, affected-row metadata, transactions, and supported legacy SQL forms.
This is an implementation detail and does not change public routes or payloads.

## Public read contracts

- The native exhibit-collection projection reads active `collections` joined to
  active ordered `exhibits`; empty active collections remain visible with a zero
  exhibit count. The list response also exposes the bounded
  `firstActiveExhibitThumbnailType` / `firstActiveExhibitThumbnailValue`
  projection for the first active child, or null when no safe child thumbnail
  exists. The migrated platform-collection projection remains backed by
  `platform_collections`.

- Native collection and exhibit detail responses preserve their existing plain
  `description`/`placardNotes` fields and additionally expose the authored
  `descriptionHtml`/`placardNotesHtml` fields when stored formatting exists.
  These fields are data, not trusted markup: the public client must sanitize
  them before DOM insertion. Published post full-content responses retain the
  existing raw content boundary for the same client sanitizer.

- Site, navigation, pages, feeds, posts, categories, artwork, collections,
  exhibits, media, profile photos, and runtime compatibility endpoints are
  read-only public surfaces unless the route catalog says otherwise.
- Atom, JSON Feed, export JSON, and mf2 endpoints preserve their existing
  formats and aliases. `/feed.xml`, `/atom`, `/feed.json`, `/jsonfeed`,
  `/export.json`, and `/export/json` are durable compatibility URLs. The two
  export aliases return the same bounded `application/feed+json` document as
  `/api/feeds/json` and perform no writes or provider calls.
- Legacy platform paths redirect permanently where a mapped canonical target
  exists, including `/posts/{id}`, `/categories/{slug}`, `/feeds`, `/p/{slug}`,
  and renamed CMS page slugs.
- Public media responses preserve content type, byte delivery, cache behavior,
  and the compatibility CORS requirement needed by embeds and immersive
  surfaces.
- The public `/portfolio/exhibit/{slug}` view consumes the approved exhibit
  detail read and renders image items only through the approved same-origin
  `/media/{id}` delivery route; non-image items remain labeled until their
  dedicated runtime contracts are implemented.

- The protected `GET /api/admin/pieces/{id}/versions` endpoint exposes bounded
  version metadata, including draft-attempt status and notes, to the admin
  artwork editor only. It does not expose source code or binary media.

## Auth and account contracts

The initial local auth boundary provides `GET /api/auth/session`,
`GET /api/auth/csrf`, and `POST /api/auth/logout`. Sessions are stored in the
existing `sessions` table using a one-way token hash; cookies are HttpOnly,
SameSite=Lax, and Secure in production. CSRF tokens are signed against the
active session and are required for future state-changing routes. A
development-only `POST /api/auth/dev-login` route may establish a session for
an explicitly configured local test user; it is unavailable in production and
does not represent OAuth or magic-link delivery.

- Public member sign-in supports configured GitHub, Google, Microsoft, and
  Facebook OAuth providers plus email magic links when SMTP is configured.
- Admin access uses the same provider family but requires provider-specific
  allowlists or the configured admin email policy.
- There is no public registration route; account creation happens through
  OAuth or email magic-link sign-in.
- Magic-link tokens are stored as hashes, are single-use, expire after 15
  minutes, and use neutral request responses to reduce account enumeration.
- Login, settings, profile-photo, and ownership behavior must be tested for
  anonymous, authenticated, wrong-owner, expired-token, invalid-state, and
  provider-failure cases.

## Write and content contracts

- Contact form validation, CSRF, honeypot, reCAPTCHA, SMTP delivery, and
  inline success/error behavior are part of the user-facing contract.
- Contact submissions are emailed and not persisted; newsletter signups are
  persisted separately with consent behavior.
- Blog comments support read, create, edit, and delete boundaries. Reactions
  are currently read-only in the legacy application and display zero when no
  rows exist; this behavior must not be accidentally invented or removed.
- Scheduled publishing changes eligible posts to published; syndication stays
  human-initiated and must not become an automatic side effect.

## Protected category administration contract

The React/Node rewrite exposes the legacy category administration capability
through protected, CSRF-protected admin APIs. Category operations are scoped to
`blog` or `portfolio`, use bounded names/descriptions and normalized unique
slugs, preserve active ordering, and soft-delete rather than physically
removing categories. Invalid scopes, identifiers, payloads, duplicate slugs,
missing records, authentication, authorization, CSRF, and database failures
return bounded JSON errors. Category assignment remains separate from category
lifecycle operations.

## Protected recycle-bin contract

The admin recycle bin exposes soft-deleted legacy records for pages, exhibits,
portfolio media categories, blog categories, collections, media files, media
assets, posts, and comments. The current React/Node slice supports protected
listing and reversible restore; restore clears `deleted_at`. Permanent single-
record purge and domain-wide empty operations remain intentionally unexposed
until their exact destructive route scope is approved. All available
operations are admin-authenticated and CSRF-protected, require explicit
type/id validation, and return bounded JSON errors. No recycle-bin operation
is reachable through the anonymous public API.

## Protected feed-source read contract

The protected admin feed-source read surface returns configured source metadata,
cadence, enabled state, fetch status, import count, and next-fetch timestamp
from the legacy `feed_sources` table. It does not fetch remote URLs, ingest
items, approve imports, or invoke syndication providers; those write and
network operations remain separate adaptations.

The current configuration slice also supports protected create and edit
operations for feed sources. Names and profile fields are bounded, cadence is
limited to the legacy hourly/daily/weekly/monthly values, and source URLs must
be valid HTTP(S) URLs. Saving configuration never contacts the configured URL.

Pending feed-import moderation is also a protected, non-network surface:
admins can inspect bounded pending items and reject an item without creating a
post. Approval-to-draft is now also available as a protected database-only
operation: it creates a draft with source provenance and marks the import
approved without fetching the remote URL. Fetching/parsing remains separate.

The protected admin exhibit inventory exposes all non-deleted legacy exhibits,
including draft status, ordering, metadata, and bounded media-item metadata.
It is read-only in this slice; exhibit create/edit/reorder/delete operations
are now adapted except deletion; exhibit media-item mutation remains separate.

## Rewrite safety boundary

The legacy API documentation names `php scripts/serve-local.php` as a local
launcher, but that launcher verifies and permits normal writes to the copied
live database. It must not be used for rewrite development or tests. The
guarded `npm run db:inspect` command may load the live PHP target for
read-only parity reconciliation; application runtime writes, tests, imports,
and migrations use separately approved targets.

## Verification requirements

For each contract, capture status code, redirect location, content type,
response shape, cache/security headers, authentication state, feature state,
side effects, and failure behavior. Store only sanitized fixtures and
non-secret evidence in the rewrite repository.

## Rewrite scaffold health contract

- `GET /health` remains database-independent and returns API process status.
- `GET /health/database` returns `503` with `not_configured` when the required
  `DB_HOST`, `DB_NAME`, `DB_USER`, and `DB_PASS` environment variables are not
  all present.
- When database configuration is present, the endpoint performs only `SELECT
  1`; success returns `200` with database status, while connection failure
  returns a bounded `503` response without driver errors or credentials.
- The health probe is an infrastructure boundary, not a substitute for the
  complete CMS API. All legacy database-backed functions remain required in
  the subsequent implementation issues.

## Verified first public slice

The React `/blog/feeds` page presents the published-post and active-category
feed links while the existing XML, JSON Feed, and mf2 endpoints remain the
machine-readable contracts. Rendering the directory performs no writes,
refreshes, or provider calls.

## Public artwork runtime contract

The active artwork detail boundary also exposes the selected current version's
stored HTML, CSS, and JavaScript source through `GET
/api/art-pieces/{id}/render`. The response is limited to active, non-deleted
pieces and the current version selected by the existing `current_version_id`
relationship. It returns bounded source fields and media metadata only; binary
media remains available through the existing same-origin media routes.

The React client renders this source in a sandboxed `iframe` using `srcDoc`.
For the PHP-compatible regular piece runtime, the frame has
`allow-scripts allow-same-origin` and no network-capable permissions; source
and media references are constrained to same-origin paths. This is a scoped
compatibility exception for piece camera/gesture parity. Custom theme runtime
continues to use the opaque `allow-scripts` boundary.
Missing pieces, missing current versions, invalid identifiers, and unavailable
database configuration return the established bounded 400/404/503 responses.

The current local MVP implements and tests these read-only contracts:

- `GET /embed/posts/{id}` returns a standalone React-rendered HTML document for
  a published post. It preserves the legacy author/title/content/canonical-link
  surface, renders HTML content only after the shared allowlist sanitizer, and
  renders plain-text content as text. Missing or unpublished posts receive the
  bounded unavailable state; no write, provider call, or remote fetch occurs.
- `GET /api/profile-photos/{filename}` streams an active profile-photo blob by
  exact filename with its stored MIME type and immutable cache policy. Invalid
  or missing filenames return bounded 400/404 responses.
- `GET /api/runtimes/{path}` preserves the legacy compatibility redirects for
  the four known runtime assets (`p5`, `c2`, and the two Three.js modules).
  Unknown runtime paths return 404; the rewrite does not proxy or download
  arbitrary remote URLs.

- `GET /api/site`, `GET /api/navigation`, and `GET /api/pages` return bounded
  JSON mappings from the configured MySQL source. Published page sections
  retain the compatibility `content` plain-text projection and also expose
  additive `contentHtml` from stored CMS content. React must pass that field
  through its allowlist sanitizer before DOM insertion; scripts, executable
  attributes, unsupported tags, and external resources are removed.
- `GET /feeds` permanently redirects to `/blog/feeds`.
- `GET /portfolio/collections` permanently redirects to
  `/portfolio/exhibit-collections`.
- `GET /portfolio/collection/{slug}` renders a published native exhibit
  collection from the `/api/exhibit-collections/{slug}` projection, including
  its ordered exhibit links and optional public comments. Unknown or inactive
  collections render the bounded unavailable state.
- `GET /portfolio/categories` permanently redirects to `/portfolio/art-media`.
- `GET /portfolio/category/{slug}` permanently redirects to
  `/portfolio/art-media/{slug}`.
- Unknown API paths return `404 {"error":"not_found"}`. Unknown public page
  paths are rendered as a bounded React not-found state.

Authenticated profile settings are available through
`GET /api/auth/profile-settings` and `POST /api/auth/profile`. The read is
limited to the active session's profile; the write requires the signed CSRF
token and bounds name, bio, and HTTP(S) website values. The React
`/user/settings` route uses these contracts. Profile-photo upload and the
optional style-column update are available through `POST
/api/auth/profile/photo` and `POST /api/auth/profile/style`; style updates use
an allowlisted optional-column probe and return a bounded conflict when the
legacy database has no style columns.

The approved next read slice adds these bounded, anonymous endpoints:

- `GET /api/posts?limit={1..100}&offset={0..}` returns published posts with
  sanitized text content, public author metadata, categories, and counts.
- `GET /api/posts/{id}` returns one published post or a bounded 404 response.
- `GET /api/categories` returns active blog categories and published counts.
- `GET /api/categories/{slug}/posts?limit={1..100}` returns published posts
  for one active blog category.

The same category endpoints accept `scope=portfolio` for the public art-media
projection: `GET /api/categories?scope=portfolio` returns active portfolio
taxonomy with active-piece counts, `GET /api/categories/{slug}?scope=portfolio`
returns one active portfolio term, and
`GET /api/categories/{slug}/posts?scope=portfolio` returns its active art
pieces under a `pieces` field. The default scope remains blog and its response
contract is unchanged.

These endpoints intentionally omit `social_post_drafts`, pending provider IDs,
and other internal/provenance fields. No endpoint in this slice writes to the
database or invokes feed import or syndication.

The next approved read surface adds active art-piece listing/detail and
non-draft version history through `/api/art-pieces`,
`/api/art-pieces/{id}`, and `/api/art-pieces/{id}/versions`. These ordinary JSON
responses expose safe discovery metadata while excluding deleted records and
draft-attempt versions. Complete HTML/CSS/JavaScript and referenced image,
3D, and other assets belong to the separate approved download/export surface;
no mutation or provider call is performed by these read APIs.

The same read-only slice includes active platform-collection discovery,
collection detail, and ordered item references through `/api/collections`,
`/api/collections/{slug}`, and `/api/collections/{slug}/items`. Collection
responses expose safe metadata and item identifiers; complete downloadable
artifacts remain part of the separate export contract.

The artwork read surface also includes active exhibit listing/detail/item
reads through `/api/exhibits`, `/api/exhibits/{slug}`, and
`/api/exhibits/{slug}/items`. Responses expose public exhibit metadata and
bounded item references/metadata while excluding deleted records and raw
embedded HTML; complete source/assets remain in the dedicated export boundary.

The approved search read surface is `/api/search?q={query}&type={type}&sort={sort}`.
It is bounded to ten results per content type, searches only published/active
records, accepts the legacy type filters (`posts`, `pieces`, `collections`,
`platform-collections`, `exhibits`, and `pages`), and supports `newest` or
`relevance` ordering. Empty or overlong queries return an empty result set;
the response contains safe titles, URLs, content-type labels, and bounded
snippets with only server-generated `<mark>` highlighting. It performs no
publishing, indexing, or other database write.

The public comment read surfaces preserve the legacy JSON list shape for
published posts, art pieces, exhibits, and exhibit collections. They include
only comment id, author display name, content, creation timestamp, and a false
anonymous `can_manage` flag; deleted comments and actor identity fields are
excluded. The React client renders the comment panel only when the target
record has `comments_enabled`; comment creation, editing, and deletion remain
authenticated write contracts. The initial write slice implements the four
legacy comment-create routes plus `/api/comments/{id}/edit` and
`/api/comments/{id}/delete`; it requires an active session and signed CSRF
token, bounds content to 1–500 characters, honors the honeypot field, and
enforces ownership for edit/delete. Provider-independent auth and moderation
remain separate boundaries.

`GET /api/posts/{id}/full` returns `{ "content": ... }` for a published post,
preserving the complete stored content as a separate compatibility contract.

The initial admin post-write boundary implements
`POST /api/admin/posts/create`, `POST /api/admin/posts/{id}/edit`, and
`POST /api/admin/posts/{id}/delete`. These routes require an active admin
session and signed CSRF token. Title/content/status/schedule fields are
validated server-side; drafts and scheduled posts remain excluded from public
reads, and deletion is soft. The admin-only `GET /api/admin/posts?limit={1..100}`
boundary returns active posts across draft, published, and scheduled statuses
for the editor, including raw content and scheduling metadata; it requires the
same admin session and CSRF boundary. The protected
`POST /api/admin/posts/{id}/categories` boundary replaces the post's selected
blog-category assignments after validating every category ID and preserving
the portfolio category scope. Category sections,
syndication, and richer write-side validation remain separate follow-up work.

The admin comment moderation boundary implements `GET /api/admin/comments`
and `POST /api/admin/comments/:id/delete`. Both require an authenticated admin
session; the state-changing delete requires a signed CSRF token. The list returns only active comments in
reverse creation order with bounded post context; deletion is a soft delete
and returns a bounded not-found response when the comment is absent or already
deleted.

The admin media boundary also provides `GET /api/admin/media?limit={1..100}`
for active `media_files` metadata without binary payloads. It is protected by
the same admin session and rate-limit boundary; state-changing media operations
also require CSRF. It exists to drive the
local media management surface; binary upload, confirmation, replacement, and
deletion remain separate mutation routes.

The public form boundary provides `GET /api/forms/{id}` for active reusable
forms referenced by page sections. Responses include only display-safe form
metadata, ordered fields, and the server-computed boolean
`form.deliveryAvailable`. For contact forms, that boolean is true only when
the server has both the contact mail sender boundary and a configured
recipient. Newsletter forms currently return `false` and must not be rendered
by public clients; newsletter persistence remains an internal capability until
an owner-approved public re-enable decision.
Recipient addresses, encrypted reCAPTCHA values, and provider credentials are
excluded. The protected admin form metadata
boundary provides `GET /api/admin/forms`, `POST /api/admin/forms/create`, and
`POST /api/admin/forms/{id}/edit` for bounded form identity, type, status,
labels, and messages; encrypted/provider secrets remain excluded. Field CRUD
is provided by `GET /api/admin/forms/{id}/fields`,
`POST /api/admin/forms/{id}/fields/create`,
`POST /api/admin/forms/fields/{fieldId}/edit`, and
`POST /api/admin/forms/fields/{fieldId}/delete`. These routes preserve the
existing `form_fields` shape with bounded keys, labels, field types, options,
required state, and ordering. Recipient configuration and provider secrets
remain excluded from public responses; the admin form metadata boundary stores
an optional validated `recipientEmail` for the existing contact-form schema.
SMTP delivery is available through a server-only native transport when the
complete `SMTP_*` configuration is present. The Node app also exposes
injectable server-only mail boundaries for deterministic local capture of
magic-link and contact messages; no mail credentials or message contents are
returned to clients. Production rejects plaintext SMTP configuration.

`POST /api/forms/{id}/submit` accepts bounded field values only for active
newsletter forms and stores a validated email in `newsletter_subscribers`
with duplicate-safe behavior. It applies the public submission rate limit and
honeypot check. Email/contact forms return a truthful unavailable response
when SMTP is not configured or the SMTP server rejects the message; no
submission payload is logged.

Approved form-option representation (issue #80, owner-approved 2026-09-08):
historical `options_json` string arrays remain accepted internally, while
public and admin reads return normalized ordered `{ value, label }` pairs.
Malformed, blank, duplicate, or over-limit option entries fail closed per the
bounded parser contract. Public select submissions must supply one of the
configured machine `value`s; an unknown value is rejected with a bounded 422.
No submitted personal data is logged.

The initial CMS page-write boundary implements
`POST /api/admin/pages/create`, `POST /api/admin/pages/{id}/edit`, and
`POST /api/admin/pages/{id}/delete`. These routes require an admin session and
CSRF token, allow only normalized non-reserved slugs, preserve slug redirects
when an existing page is renamed, keep drafts private, and refuse deletion of
system pages (`home`, `about`, and `contact`). Navigation reordering,
restore/hard-delete, and optimistic concurrency remain open.

The page-section write boundary now implements section create, edit, delete,
and reorder routes. Section content and metadata are bounded, required
sections cannot be deleted, and reorder operations are scoped to their parent
page. Form-backed sections load active display-safe form metadata, and the
authenticated `/admin/forms` surface now manages form identity/type/status,
display labels/messages, and recipient email; field CRUD is also available
through its protected management boundary.

The protected `GET /api/admin/pages` boundary returns bounded metadata and
sections for active published and draft pages so the local CMS editor can
manage drafts without exposing them through public page reads.

Page edits accept the previously observed `updatedAt` value from the protected
admin read. When supplied, the write is conditional on that timestamp and
returns a bounded `409 page_conflict` response when another writer has changed
the page, preventing stale edits from synchronizing navigation or slug
history.

The protected `GET /api/admin/navigation` boundary returns the bounded
navigation list, including hidden items, for admin ordering and visibility
management. Public navigation remains visible-item-only.

The public site boundary implements `GET /api/site` with bounded public-copy,
theme metadata/token, and isolated theme-runtime fields. The protected
site-settings boundary implements `GET /api/admin/site-settings`
and `POST /api/admin/site-settings`. It exposes and updates only bounded,
non-secret site identity values from `site_settings`: title, hero text,
canonical URL, CTA, logo URLs/layout, theme labels, palette, and default theme
mode. Executable theme code, settings JSON, provider credentials, OAuth values,
and other sensitive fields remain excluded.

The navigation write boundary implements external-item creation, external-label
updates, visibility toggles, external-target toggles, external-item deletion,
and visible/hidden ordering. Only external items may be deleted or have their
label/target changed; page and system items remain protected. All operations
require an admin session and CSRF token.

The initial artwork write boundary implements admin piece create, metadata edit,
optional append-only version creation containing HTML/CSS/JavaScript source,
and soft deletion. Payloads are bounded and provider-free; code is stored as
provenance data and is not executed by the API. Version create/edit payloads
also accept bounded structured media references, which are validated against
active `media_files` rows and persisted in `art_piece_version_media_refs`.
AI generation/refinement, version deletion/forking, and immersive behavior
remain separate boundaries. The protected `POST /api/admin/pieces/{id}/categories`
boundary replaces only active portfolio-category assignments.
The protected `GET /api/admin/categories?scope=portfolio` boundary supplies
active portfolio taxonomy to the admin editor; public category responses remain
blog-scoped.

Version lifecycle routes now also support version create/edit, set-current,
fork-as-draft, and deletion of non-current versions. Every operation verifies
the parent piece/version relationship; draft-attempt rows cannot become
current, and deleting the current version is refused to preserve a valid
current-version pointer.
The current React summary view does not inject this field into the DOM; rich
HTML rendering requires a separately verified sanitizer and browser-security
slice.

Live read-only profiling confirms this is required for parity rather than an
empty edge case: 11 published posts and 3 published pages currently use HTML
content, and the source has 3 image plus 1 iframe exhibit-media item. The
rich-content implementation must therefore be treated as an explicit future
slice, with an allowlist sanitizer and browser verification before exposing
HTML through the React view.

`GET /api/users/{username}` provides a public profile read for a username or
numeric user id. It returns bounded public profile fields, published authored
posts, owned art-piece summaries, and public comment summaries; it never
returns email, role, provider identity, session, or OAuth fields.

`GET /api/p/{slug}` returns one published page with its public metadata and
sanitized section text, matching the page entry in `/api/pages`. The browser
route `/p/{slug}` resolves the same published page while preserving the
canonical page URL for links generated by the rewrite.

The verified feed aliases `/feed.xml` and `/atom` return the published Atom
feed, `/feed.json` and `/jsonfeed` return the published JSON Feed, and
`/feeds/mf2` returns the published mf2 JSON representation. They share the
same bounded read path as the `/api/feeds/*` endpoints and never trigger feed
refresh or syndication.

Published CMS pages also expose single-entry feeds at `/{slug}/feed.xml` and
`/{slug}/feed.json`. They include only published pages, preserve the canonical
page URL, and return 404 for unknown or unpublished slugs. The `/p/{slug}`
feed aliases permanently redirect to those canonical page-feed URLs. The
legacy API aliases `/api/p/{slug}/feeds/atom` and
`/api/p/{slug}/feeds/json` return the same bounded single-entry feed
representations directly, with published-page lookup and unavailable errors.

Category feed compatibility is also implemented for
`/blog/category/{slug}/feed.xml`, `/blog/category/{slug}/feed.json`, and the
six `/categories/{slug}/...` Atom/JSON aliases. These routes return only
published posts in an active category, use the same bounded escaped builders,
and return bounded not-found or service-unavailable errors without writes.

Controlled artifact assembly and the approved public media boundary can read
migrated `media_files` and `media_assets` bytes. The compatibility routes
`GET /image/{id}`, `GET /media/{id}`, `GET /api/media-assets/{id}`, and
`GET /api/media/{filename}` deliver active binary records with stored MIME
metadata, bounded cache validators, and no database writes. The approved
`GET /api/media/{filename}/collections` route returns metadata without binary
data plus active collection references. Missing records return 404; invalid
identifiers return bounded 400/404 responses; video delivery supports bounded
HTTP byte ranges.

The approved local MVP media-write contract adds an admin-only, CSRF-protected
native-media lifecycle using the existing `media_files` LONGBLOB schema:

- `POST /api/admin/media/upload` accepts a raw binary body with `X-Filename`
  and claimed `Content-Type` headers, inspects the bytes server-side, enforces
  bounded type/size rules, and creates a `draft` row.
- `POST /api/admin/media/:id/confirm` requires non-empty bounded alt text and
  promotes a draft row to `ready`.
- `POST /api/admin/media/:id/replace` validates a replacement binary and
  returns the row to `draft` until it is confirmed again.
- `POST /api/admin/media/:id/delete` soft-deletes the row, while
  `POST /api/admin/media/:id/destroy` permanently deletes it.

The current legacy schema has no per-media owner relation, so this MVP uses an
admin authorization boundary rather than pretending to provide user-level
ownership. All media lifecycle writes remain local-only until a later release
gate approves deployment. Storage failures, invalid bytes, invalid metadata,
missing records, authentication failures, CSRF failures, and rate limits use
bounded JSON errors.

These are the first verified routes, not a claim that the 323-route legacy
catalog has been implemented. Rich post content, media, authentication
providers, remaining CMS writes, and complete artifact exports remain
explicitly open in the implementation issues.

The scheduled-publishing boundary implements `POST /api/cron/publish-posts`.
It requires a non-public `CRON_SECRET` supplied through `X-Cron-Secret` or a
Bearer authorization header, promotes due non-deleted scheduled posts to
published, clears `scheduled_at`, and returns the transitioned ids. Repeated
runs return an empty id list after the state transition. Automatic feed
ingestion and external syndication remain disabled. Success and failure
outcomes are recorded in the existing `audit_log_events` table; an audit-write
failure is returned as a job failure rather than a false success.

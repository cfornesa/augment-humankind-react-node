# Rewrite backlog

## Current open scope — 2026-09-06

The authoritative working task map is `_docs/tasks.md`; the complete ordered
manifest and triage are in `docs/task-distillation.md`, with criterion-ready
definitions in `docs/github-issues.md`. The current parity batch is ordered
#65 → #66 → #67. Closed issues remain closed; historical pending/parent wording
below is not authorization to reopen them. #65, #66, and #67 are complete and
closed; next handoff is production-readiness and republish assessment.

Everything below is retained historical evidence, not a second active task list.

This is the rewrite work register. GitHub issues are now required for
actionable work. Actionable work also belongs in
`_docs/tasks.md` and follows the existing discovery gate. The reconciled local
manifest is `docs/task-distillation.md`; it does not substitute for GitHub
Issues.

## Approved parity issue decomposition

- [completed] Full CMS parity decomposition is scoped in
  `docs/full-parity-task-proposal.md` and reconciled into approved GitHub child
  issues #21–#46. The issues are based on the legacy PHP
  controllers/routes/schema and current React/Node implementation. Existing
  AH parent issues remain open; creating these issues did not authorize
  implementation or issue closure.

## Active discovery

- [completed] AH-01 Reconcile the React/Node rewrite plan and retain the PM →
  engineer → QA workflow; `_docs/tasks.md` and this register are aligned.
- [deferred] AH-02 [#1](https://github.com/cfornesa/augment-humankind-react-node/issues/1) Verify Hostinger runtime and database capabilities before eventual deployment; current known facts are recorded, and the remaining hPanel evidence is not a local-MVP blocker.
- [completed] AH-03 [#2](https://github.com/cfornesa/augment-humankind-react-node/issues/2) Reconcile the live database read-only and create a separate disposable write-test target; the corrected exporter was imported twice into the local rewrite target, exact key counts and aggregate media-byte hashes match the live source, foreign-key orphan checks are zero, and the derived disposable test target resets successfully.
- [completed] AH-04 [#3](https://github.com/cfornesa/augment-humankind-react-node/issues/3) Inventory legacy routes, roles, content, media, jobs, and tests; live evidence reconciles 49 tables/590 columns, including the `art_piece_categories` table whose provenance is now tied to the legacy portfolio-taxonomy migration and setup manifest. The discovery verifier checks the 323-route baseline plus exactly nine approved rewrite additions, and the issue's full inventory acceptance criteria passed QA.
- [completed] AH-05 [#4](https://github.com/cfornesa/augment-humankind-react-node/issues/4) Classify behavior as preserve, redesign, defer, or retire; the disposition register in `docs/ah04-ah05-decision-matrix.md` covers every inventory capability and names its evidence or approval boundary. Remaining provider, browser, export, and deployment work stays explicit in linked issues.
- [completed] AH-06 Select the secure MVP architecture before adding dependencies; React/Vite + TypeScript, Express/Node + TypeScript, MySQL, same-origin intent, secure server-side sessions, and deterministic local doubles are approved and recorded in `DECISIONS.md` and `docs/dependencies.md`.
- [completed] INFRA-01 [#47](https://github.com/cfornesa/augment-humankind-react-node/issues/47) Configure the React/Node runtime to use the same MySQL backend as the coexisting PHP application, with a bounded configurable pool, queued connection acquisition, keepalive/timeouts, aggregate worker-budget validation, and concurrent local verification. Host-specific capacity evidence remains a deployment-readiness boundary.

## Implementation planning

The first implementation target is the secure local boundary in
`docs/local-mvp-scope.md`. Hostinger deployment and the copied production MySQL database
remain outside this implementation phase.

- [completed] AH-06a Scaffold the approved local web/API workspace without a
  database connection; add health checks, configuration boundaries, and
  dependency-free verification. `npm install`, `npm run build`,
  `npm run typecheck`, `npm run test`, and a local `npm run dev` smoke test
  pass.

- [completed] AH-06b Prepare the issue-ready implementation roadmap; source
  definitions are in `docs/github-issues.md` and are reconciled to GitHub
  issues by AH-12b.

- [completed] AH-06c [#5](https://github.com/cfornesa/augment-humankind-react-node/issues/5) Establish local configuration and logging boundaries before
  database-backed or public-shell implementation; see
  `docs/github-issues.md` for acceptance criteria. QA passed and the issue is
  closed; implementation commits are `793a133` and `4c514e8`.

- [completed] AH-07 [#6](https://github.com/cfornesa/augment-humankind-react-node/issues/6) Public shell, site settings, navigation, pages, preserved/sanitized published page sections, `/p/:slug` page compatibility, blog/category read surfaces, portfolio discovery views, legacy `/pieces` and `/collections` compatibility views, deterministic 301 redirects, and bounded not-found behavior are implemented. Browser QA covered populated, empty, loading, not-found, keyboard-focus, and 375px responsive states with no visible console errors; the shell includes a skip-to-main link. Broader route/crosswalk acceptance remains in AH-07a and dependent issues. Live-backed smoke evidence confirms representative reads return successfully; the source profile contains 3 published HTML pages.
- [completed] AH-07a [#7](https://github.com/cfornesa/augment-humankind-react-node/issues/7) Approved public route, canonical-link, not-found, and permanent-redirect behavior is covered by the route matrix, the 12-check local redirect/API verifier, and visible browser checks for `/`, `/p/bio`, `/blog`, `/portfolio`, and unknown paths. No route was removed; broader domain-specific route parity remains in dependent issues.
- [completed] AH-07-mobile [#20](https://github.com/cfornesa/augment-humankind-react-node/issues/20) Make the React public shell genuinely mobile-responsive; 320/375/390px visual and automated responsive coverage passed, including representative public routes and the contact form.
- [completed] AH-08 [#9](https://github.com/cfornesa/augment-humankind-react-node/issues/9) Authentication, sessions, profiles, admin authorization, protected content, and approved OAuth callback/account linking; provider state validation, mocked profile exchange, secure sessions, and admin-email allowlisting passed local QA. Magic-link delivery and shared multi-process rate limiting remain follow-up work.
- [completed] AH-09 [#10](https://github.com/cfornesa/augment-humankind-react-node/issues/10) CMS page integrity is implemented: protected admin page/section and navigation writes, ownership attribution, draft privacy, system-page protection, ordering, optimistic concurrency, and audit retention are covered by API tests. The protected React page editor reports the actual unauthenticated boundary. Media upload lifecycle, broader ownership mapping, and provider/import work remain in AH-09a and dependent issues.
- [in progress] AH-10 [#12](https://github.com/cfornesa/augment-humankind-react-node/issues/12) Blog, comments, feeds, search, scheduled publishing, and syndication; anonymous published post/category reads, complete published-post content, category Atom/JSON feed aliases, Atom/JSON Feed/mf2 read outputs, legacy feed aliases including `/export.json` and `/export/json`, bounded cross-content search, public comment reads, authenticated comment create/edit/soft-delete, admin post create/edit/soft-delete, admin comment listing/soft-delete, secret-protected idempotent scheduled publishing with audit-event recording, and same-origin allowlisted rich HTML rendering in post detail are implemented. Local feed ingestion and bulk trash operations are also available. Provider-specific outbound syndication adapters remain the open integration slice. Live profiling confirms 11 published posts use HTML.
- [completed] AH-11 [#14](https://github.com/cfornesa/augment-humankind-react-node/issues/14) Artwork, versions, AI boundaries, immersive surfaces, collections, and exports; safe piece/version, platform-collection, and exhibit discovery reads, approved `/portfolio/exhibits` discovery and `/portfolio/exhibit/:slug` detail rendering with same-origin image media, platform collection detail item links and safe thumbnails, admin piece create/edit/soft-delete with provider-free source versions and version lifecycle management, read-only database-backed artifact assembly, dedicated piece/collection ZIP downloads, complete HTML/CSS/JavaScript source with mixed binary asset preservation and CSS reference rewriting, compatibility list views, and local real-data download smoke verification passed QA. Binary media URLs, media references, category assignment, immersive behavior, and AI boundaries remain tracked by AH-09a and AH-11a.

AH-11 parity increment: active piece detail now reads the selected current
version's complete HTML/CSS/JavaScript and media metadata through
`GET /api/art-pieces/{id}/render`. The React view renders it in an opaque-origin
sandbox with a restrictive CSP; the existing ZIP download remains available.

AH-10 implementation note: the direct-address authenticated `/admin/posts`
surface now uses a protected all-status admin list, so active drafts are
available for editing. Category assignment, section side effects, automatic
feed ingestion, syndication, and richer write-side validation remain open.

AH-09 implementation note: the direct-address authenticated `/admin/media`
surface now provides inspected upload, required alt-text confirmation, safe
image previews, and soft/permanent deletion controls. Replacement and
media-to-content attachment remain open.

The replacement flow is now exposed in the same surface: replacement files
are inspected, staged as drafts, and require fresh accessible metadata before
confirmation. Media-to-content attachment remains open.

AH-11 implementation note: the protected `/admin/pieces/templates` React
surface now lists and edits bounded starter-template metadata and complete
HTML/CSS/JavaScript source against `art_piece_starter_templates`, preserving
generation-mode default handling and CMS audit records. Provider generation
remains a separate integration boundary.

AH-10 implementation note: `/api/cron/refresh-feeds` now adapts the legacy
scheduled feed-refresh operation with cron-secret authorization, due-source
selection, bounded SSRF-safe fetches, idempotent pending imports, per-source
status/error recording, and aggregate audit evidence. Imported content remains
pending for explicit review and is never auto-published.

AH-11 implementation note: exhibit create/edit now adapts the legacy ordered
`exhibit_media_items` save behavior. The React editor can submit bounded media
item metadata, while the API requires referenced media to be confirmed and
replaces the ordered set safely on save.

AH-09 implementation note: `/admin/media/import` now adapts the legacy remote
image import path with admin/CSRF authorization, DNS and redirect safety,
bounded downloads, byte inspection, and draft-first media storage.
The React media manager now exposes that import operation alongside local file
upload and metadata confirmation.

Local runtime note (2026-08-30): `npm run dev:verify` starts the Vite/API
development topology with the configured local database and passes its health
smoke; repository safety verification also passes with no tracked secrets.

AH-09 implementation note: page create/update now synchronizes the associated
page navigation item, preserving configured labels, URLs, visibility, and
ordering; ownership and optimistic concurrency remain open.

AH-09 implementation note: `/admin/pages` now edits section content and
reorders sections through protected APIs; required-section safeguards remain
enforced by the Node backend.

AH-09 implementation note: protected category lifecycle APIs and the direct-
address `/admin/categories` React editor now adapt the legacy blog/portfolio
scoped create, edit, soft-delete, and reorder operations.

AH-09 implementation note: the protected `/admin/trash` React surface now
lists legacy soft-deleted domains and restores selected records. Permanent
single-record purge and domain-wide empty remain separately gated.
Page records are included in the reversible restore list; permanent page
deletion remains gated.

The protected `/admin/exhibits` React editor now exposes non-deleted exhibit
records and their media-item metadata, plus bounded create/edit/reorder
operations against the legacy schema. Exhibit deletion, media-item mutation,
and permanent deletion remain open.

The protected `/admin/exhibit-collections` React editor now adapts native
collection create/edit, ordered exhibit assignment, reorder, soft deletion,
and the legacy `/admin/collections` compatibility aliases. Permanent deletion,
thumbnail capture, and richer media-picker behavior remain open.

The protected `/admin/platform-collections` React editor now adapts platform
collection create/edit, heterogeneous piece/media-asset assignment, reorder,
and soft deletion against the legacy tables. Thumbnail capture, provider-backed
generation, and richer media-picker behavior remain open.

Public portfolio collection discovery now separates native exhibit collections
from migrated platform collections at the database projection and React route
levels. Native exhibit-collection comment reads now load through the existing
route-specific lookup; authenticated portfolio comment forms and browser
verification remain open.

The legacy `/immersive/exhibits/{slug}` alias now permanently redirects to
`/immersive/collections/{slug}` through the deterministic redirect layer,
preserving the approved public URL contract.

Portfolio detail views now expose the existing authenticated comment-create
routes for pieces, exhibits, and native exhibit collections. The shared form
uses signed CSRF tokens, same-origin credentials, the existing 500-character
bound, and truthful authentication/validation errors; migrated platform
collections remain read-only because the legacy router has no comment route.

AH-10 implementation note: the protected `/admin/feed-sources` React surface
now reads legacy feed-source configuration and fetch status without contacting
remote providers and can create/edit bounded source configuration; feed
pending imports can be reviewed and rejected without network calls. Manual
ingestion now uses the SSRF-safe importer, stages idempotent pending items,
records status/audit evidence, and is available from the React editor;
approval-to-draft with source provenance and deletion are also implemented.
Syndication remains open.

AH-10 implementation note: published post detail now exposes the existing
authenticated comment-create API in the React UI. The form obtains a signed
CSRF token, enforces the API's 500-character bound, handles authentication and
validation failures, and updates the visible comment list after success;
comment forms for portfolio surfaces remain a separate UI follow-up.

AH-10 implementation note: the protected feed-source editor now adapts the
legacy single-source permanent deletion operation with explicit confirmation,
admin authentication, CSRF, bounded IDs, and local database-double coverage;
bulk deletion is now available through the protected bulk-trash endpoints.

AH-11 implementation note: art-piece version create/edit payloads now accept
bounded structured media references and persist only active media rows through
the existing `art_piece_version_media_refs` relation.

AH-11 implementation note: protected artwork category assignment now replaces
only active `portfolio` taxonomy rows through `art_piece_categories`; blog
categories remain isolated.

AH-11 implementation note: the protected artwork editor now loads bounded
version-history metadata, including draft-attempt status and notes, through
`GET /api/admin/pieces/{id}/versions`; source code and binary media remain
outside that metadata response.

Admin read note: protected admin GET requests now use session/role
authorization without CSRF, while all state-changing admin requests retain
CSRF validation. This matches the React editor's load-before-token flow.

The protected artwork admin list now includes active drafts and published
records for the local editor; a React admin piece editor remains a follow-up
surface.

The React `/admin/pieces` surface now exposes artwork create/edit/soft-delete
operations with bounded source-code fields, comments state, status, and
thumbnail metadata. It also loads active portfolio categories and persists
their assignments through the protected category boundary. When source code is
provided, the editor also selects approved image/GLB/GLTF media references for
the version. Disposable MySQL integration coverage now exercises form
metadata/field lifecycle and artwork category assignment in a rollback
transaction.

AH-10 implementation note: `/admin/posts` now loads active drafts and blog
categories and persists validated category assignments through the protected
Node API; portfolio categories remain isolated.

AH-10 implementation note: the post editor now loads confirmed image metadata
and can assign an existing image as the post's same-origin `/media/{id}`
featured-image reference.

AH-09 implementation note: `/admin/pages` now loads the protected all-status
page list, allowing local editing of drafts while public `/api/pages` remains
published-only.

The all-status page response now preserves page status and navigation
visibility, preventing an edit of a published page from silently becoming a
draft or losing its navigation setting.

The page editor now also exposes the existing search and Open Graph metadata
fields, preserving those values on local saves.

The public `/og/posts/:id` route is now implemented as a published-only,
cached 1200x630 PNG using local `sharp` rasterization; future visual parity may
refine the card layout or add approved local logo/media embedding.

It also exposes the existing page description field for complete local page
metadata editing.

The React app now includes a local-only `/login` surface for the existing
development login hook, allowing browser access to protected CMS screens
without manual API calls.

The protected `/api/admin/navigation` read now exposes visible and hidden
navigation items for the local ordering editor; public navigation remains
visible-item-only.

The `/admin/site-identity` React surface now includes protected read-only
inspection of active theme CSS/JavaScript/HTML and permanent theme snapshots,
plus approved named theme save, default reset, snapshot-before-save, and
permanent snapshot-revert controls. These writes remain admin/CSRF protected
and bounded to the existing theme tables.

The React navigation editor also exposes the existing protected visibility
toggle, so local administrators can show or hide items without leaving the
CMS.

Public-shell note: the configured same-origin light logo from the existing
`/api/site` response now renders in the accessible brand link with the site
title retained as the text fallback; no new route or schema contract was
introduced.

Collection note: existing `media_asset` collection references now render as
same-origin image links in collection detail; unknown item types remain
explicitly labeled until their legacy display contract is captured.

CMS note: the page editor now loads existing managed forms and can assign a
page section to an existing form through the already-approved section edit
boundary; new sections remain content sections by default.

Public-shell note: when both configured logo variants are same-origin, the
browser now selects the dark logo for dark color-scheme preferences while the
light logo remains the fallback.

Form parity note: public form sections now render display-safe active form
metadata and ordered fields from the existing schema. Newsletter submission is
implemented with bounded validation, rate limiting, honeypot handling, and
duplicate-safe local persistence; contact submission still requires SMTP.
Authenticated `/admin/forms` metadata list/create/edit is now implemented;
field list/create/edit/delete is now implemented with bounded options and
ordering, and admin-only recipient email configuration now uses the existing
schema column; SMTP/provider delivery remains future work.

Verification note: `local_augment_test` was reset successfully from the local
rewrite database, and the blog, CMS, and media rollback-scoped integration
suites passed against the disposable target. The live PHP database was not
used for this write-path verification.

Local-dev verification note: `npm run dev:verify` now selects a free API port,
starts the Vite/API pair, checks API health and the Vite root (including the
normal IPv6 localhost bind), and cleans up both processes. The smoke command
passed on the local stack.

Live-audit note: the explicitly authorized read-only audit was rerun against
the PHP production database; it confirmed 49 tables, 590 columns, 40 foreign
key columns, and refreshed the documented audit-log count to 2,309. No live
write or migration occurred.

Live-read note: a temporary API process using the live credentials with local
target variables removed returned HTTP 200 for the representative public read,
portfolio, collection, and feed endpoints. It issued no state-changing request
and was stopped after the probe.

Local-target note: `npm run db:local:verify` confirmed `local_augment` on the
local MySQL installation, and `npm run db:test:reset` refreshed only
`local_augment_test` (41 tables). Discovery and whitespace checks also pass.

Documentation note: the implementation runbook and repository README now
reflect that the local database-backed MVP is authorized and implemented;
provider configuration, schema changes, and Hostinger deployment remain later
gates.

Site-settings note: the approved protected read/update boundary is implemented
and mounted in the existing `/admin/pages` surface; only bounded non-secret
identity fields are exposed.

Public-rendering security note: CTA and navigation URLs are now protocol-
validated at the React boundary; only HTTP(S) values render, and unsafe
database values are omitted. New-tab links also receive `noopener`.

Piece embed compatibility is now adapted for `/embed/pieces/:id`,
`/embed/pieces/:id/data`, and `/immersive/pieces/:id` using the active version
runtime projection and an opaque-origin sandbox. Camera/audio-specific legacy
controls and other immersive image/collection surfaces remain open.

The direct `/immersive/collections/:slug` surface now reuses the active
platform-collection projection and ordered item references in React. The legacy
`/immersive/exhibits/:slug` redirect remains a separately gated public-URL task.

The `/immersive/images/:encodedRef` surface now decodes safe base64url image
references and renders bounded metadata in React. Provider-backed image
metadata enrichment and permission-sensitive immersive behavior remain open.
- [ ] AH-12 [#16](https://github.com/cfornesa/augment-humankind-react-node/issues/16) Migration reconciliation, parity verification, backup/restore, and release readiness.

GitHub issue links must be added to each actionable entry during reconciliation.
Issue creation now waits only on valid authenticated repository access, not on
the local MVP being complete.

Implementation note (2026-08-30): profile-photo binary delivery and the
allowlisted runtime-asset redirects are implemented and verified in the local
API suite. Remaining profile/authentication and runtime behavior entries remain
open for the next parity slices.

Implementation note (2026-08-30): site-identity settings and navigation-order
compatibility aliases now persist through the protected local Node API. Theme
generation, site assets, and public-copy editing remain open parity slices.

Implementation note (2026-08-30): feed-source approve/reject aliases use the
protected local pending-import workflow, and manual ingestion now connects the
React editor to the SSRF-safe remote fetcher. Imported items remain pending and
are never auto-published; external syndication remains open.

Implementation note (2026-08-30): feature-flag registry and dependency-aware
settings persistence are implemented in the local React/Node surface. AI
provider actions remain separate from local feature toggles.

Implementation note (2026-08-30): public-copy read/save is implemented against
the existing settings JSON storage. Site-asset binary lifecycle and richer
field-level copy UX remain open parity work.

Implementation note (2026-08-30): site-identity asset upload, inventory, and
scoped deletion now use the existing inspected LONGBLOB schema. Theme-code
editing and richer asset replacement behavior remain open parity work.

Implementation note (2026-08-30): protected theme-code and snapshot inventory,
save/reset/revert operations are implemented with bounded executable-code
fields and automatic rollback snapshots.

Implementation note (2026-08-30): legacy AI profile and encrypted-key CRUD
aliases now reuse protected local Node operations. The opt-in AI provider
boundary is implemented; accepted-result persistence remains separate.

Implementation note (2026-08-30): platform-connection and local syndication
compatibility aliases now reuse protected metadata CRUD. Provider authorization,
refresh, and publishing remain open integration work.

Implementation note (2026-08-30): legacy AI-persona entry points now reuse the
protected local persona CRUD and React manager. The opt-in provider execution
boundary is implemented; editor persistence remains open.

Implementation note (2026-08-30): OAuth-application metadata edit and platform
diagnostics aliases now reuse protected local operations. Provider callbacks,
token refresh, and publishing remain open integration work.

Implementation note (2026-08-30): admin profile-photo upload now reuses the
inspected local `profile_photo_assets` storage boundary. Provider callbacks and
other external integrations remain open.

Implementation note (2026-08-30): the legacy OAuth-start alias now generates
signed provider state locally, and callback exchange/account linking/session
creation are implemented. Token refresh remains open.

Implementation note (2026-08-30): the legacy piece status-transition route now
supports bounded active/draft/archived updates. Thumbnail capture and AI-backed
piece workflows remain open parity work.

Implementation note (2026-08-30): the legacy `/admin/ai/profiles` entry point now
reuses the protected local AI-profile manager. Provider execution and callbacks
remain open integration work.

Implementation note (2026-08-30): browser PNG thumbnail capture now uses the
inspected local media lifecycle and links the resulting `/image/:id` to the
piece. AI generation and richer capture UI remain open parity work.

Implementation note (2026-08-30): platform-collection browser PNG thumbnail
capture now reuses the inspected local media lifecycle. A richer capture UI
remains open parity work.

Implementation note (2026-08-30): legacy AI vendor preference updates now map to
local user/settings persistence with bounded profile IDs. Provider execution and
credential exchange remain open integration work.

Implementation note (2026-08-30): generated-piece save now persists bounded
provider-produced code locally through the existing piece/version lifecycle.
Generation, regeneration, and refinement providers remain open integration work.

Implementation note (2026-08-30): accepted refinement saves now persist a
bounded append-only current version through the local piece lifecycle. Provider
refinement and draft-attempt orchestration remain open integration work.

Implementation note (2026-08-30): the React artwork editor now exposes the
existing protected PNG thumbnail-capture workflow. Canvas-specific automatic
capture remains open parity work.

Implementation note (2026-08-30): verified React routing now covers the legacy
AI-profile, encrypted-key, and syndication creation entry points. Provider
execution and richer workflow-specific screens remain open parity work.

Implementation note (2026-08-30): the React AI settings surface now exposes
local vendor-profile preferences for the legacy generation workflows. Provider
execution and callback integration remain open parity work.

Implementation note (2026-08-30): legacy generation and preview GET entry points
now resolve to the protected React artwork workspace. Provider generation and
regeneration remain open integration work.
## Current MVP implementation

- [x] Implement approved theme persistence, OAuth callbacks/account linking,
  opt-in AI provider boundaries, and admin bulk-trash operations.
- [x] Connect AI artwork drafting to the React editor as a review-first,
  provider-backed workflow using the existing versioned save operation.
- [x] Delegate the immersive runtime capabilities required by legacy camera,
  microphone, orientation, fullscreen, and audio behavior while preserving the
  sandboxed generated-artwork boundary.
- [x] Reconnect the page-trash, artwork-regeneration, and platform OAuth
  callback compatibility aliases to the adapted Node handlers.
- [ ] Implement provider-specific platform publishing adapters and verify them
  against mocked provider contracts before any external publishing is enabled.
- [ ] Connect approved AI results to piece/theme editors and persist accepted
  results through the existing append-only/versioned database operations.

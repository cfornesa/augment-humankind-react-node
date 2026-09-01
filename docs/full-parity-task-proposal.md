# Full CMS parity task proposal

Status: discovery complete; decomposition approved and reconciled into GitHub child issues.

This proposal compares the current React/Node rewrite with the legacy PHP
application, its controllers, route catalog, migrations, and reconciled live
read-only schema/data evidence. It scopes implementation work only. It does
does not authorize implementation, database writes, provider calls, issue
closure, deployment, or domain cutover. The approved child issue creation did
not authorize implementation.

## Findings

The legacy application is a feasible blueprint for the rewrite. It contains
the route/controller behavior, database schema and migrations, feature flags,
algorithm helpers, admin views, and external-integration boundaries needed to
define every preserved operation. The rewrite currently has a working local
foundation and many adapted API slices, but several capabilities are still
only partially adapted, represented by local-only boundaries, or lack the
full browser and failure-path evidence required for parity.

The existing AH-07, AH-09, AH-10, AH-11, and AH-12 issues are umbrella records.
They should remain parent issues for traceability, while the criterion-sized
children below become the implementation units. A child is not a claim that
its parent is complete.

## Proposed criterion-sized issues

### FP-01 — Complete public route and canonical URL parity

Parent: AH-07/#6 and AH-07a/#7. Dependencies: current read APIs.

Goal: verify and complete every public page, blog, portfolio, collection,
profile, embed, media, feed, OG-image, and redirect surface in the legacy
route catalog.

Acceptance criteria:

- Every public legacy route has an explicit React/Node handler or permanent
  redirect with status, content type, authentication, and not-found behavior
  recorded in `docs/route-matrix.md`.
- Canonical links, slug-history redirects, trailing-slash behavior, and
  legacy aliases match the approved route contract.
- Published-only visibility and bounded error responses are tested for empty,
  populated, unpublished, deleted, malformed, and unavailable records.
- Automated browser/API coverage passes for representative routes at desktop
  and narrow widths without console errors or horizontal overflow.

### FP-02 — Finish public shell content, forms, and accessible responsive states

Parent: AH-07/#6 and AH-07-mobile/#20. Dependencies: FP-01.

Goal: bring the React shell to user-facing parity for site copy, configured
navigation, contact/forms, loading/error states, profile surfaces, and
accessibility behavior.

Acceptance criteria:

- Database-backed site settings, public copy, navigation, active forms, and
  profile content render without hardcoded site-specific replacements.
- Contact/newsletter forms provide legacy validation, honeypot, disabled
  configuration, success, and error behavior; real email delivery is a
  separate provider child.
- Automated responsive coverage verifies 320/375/390px and desktop layouts,
  touch targets, keyboard focus, reduced motion, long content, empty states,
  and not-found states.

### FP-03 — Complete CMS page editing and integrity workflows

Parent: AH-09/#10. Dependencies: AH-08/#9 and FP-01.

Goal: finish page/section management as a usable CMS rather than only an API
surface.

Acceptance criteria:

- Admin UI supports page and section create/edit/reorder/publish/draft,
  system-page protections, soft deletion, restore, permanent deletion, and
  navigation synchronization.
- Ownership, admin authorization, CSRF, validation, stale-write/concurrency
  rejection, audit records, and draft privacy are enforced server-side.
- Stored plain text and approved rich HTML round-trip without unsafe markup or
  accidental content loss, with automated browser and database tests.

### FP-04 — Complete media attachment and asset lifecycle parity

Parent: AH-09a/#11. Dependencies: FP-03.

Goal: connect inspected LONGBLOB media to all legacy content owners and finish
the media manager.

Acceptance criteria:

- Media can be attached, replaced, previewed, detached where supported, moved
  to trash, restored, and permanently deleted for all applicable legacy
  owners: pages, posts, pieces, versions, exhibits, collections, forms, site
  assets, and profile photos.
- Upload/import validation inspects bytes rather than trusting filename or
  client MIME; size, type, ownership, orphan, and failed-storage paths are
  tested.
- Delivery preserves MIME, cache validators, bounded ranges, safe filenames,
  draft privacy, and the approved binary URL contract.
- Browser coverage verifies accessible metadata, broken media, replacement,
  confirmation, and deletion states.

### FP-05 — Complete authentication, profiles, and account lifecycle parity

Parent: AH-08/#9. Dependencies: AH-03 and FP-02.

Goal: finish local identity and user-facing account behavior before real
provider configuration.

Acceptance criteria:

- Login/logout, session expiry/invalidation, profile editing, profile photo,
  style preferences, admin allowlisting, protected routes, and wrong-owner
  denial match the legacy behavior.
- Magic-link request/verify uses a local mail double with hashed tokens,
  expiration, replay prevention, enumeration-safe responses, rate limits, and
  audit evidence.
- OAuth start/callback/account-linking contracts are tested with provider
  doubles, including state, callback errors, duplicate identities, and safe
  token handling; real provider configuration remains separately approved.

### FP-06 — Complete blog, taxonomy, comments, and reactions parity

Parent: AH-10/#12. Dependencies: FP-03 and FP-05.

Goal: finish content-management and public interaction behavior around posts.

Acceptance criteria:

- Admin post/calendar/category UI supports create/edit/draft/publish/schedule,
  category assignment, section content, soft deletion, restore where legacy
  behavior provides it, and validation.
- Public post rendering preserves approved HTML/plain-text behavior, featured
  media, author data, comments-enabled flags, timestamps, and canonical links.
- Comment create/edit/soft-delete, moderation, ownership, honeypot,
  validation, rate limits, and reaction behavior are implemented and tested.
- Deleted, draft, scheduled, and unauthorized records never leak through any
  public route or feed.

### FP-07 — Complete feeds, search, imports, and scheduled jobs

Parent: AH-10a/#13. Dependencies: FP-06.

Goal: finish compatibility feeds and operational publishing behavior.

Acceptance criteria:

- All legacy Atom, JSON Feed, mf2, category, page, and export aliases return
  approved bounded contracts, including escaping and canonical metadata.
- Search covers legacy content domains with bounded pagination, safe query
  handling, empty results, and consistent ranking/order behavior.
- Feed-source CRUD, scheduled refresh, idempotent import, pending moderation,
  approval/rejection, source failure status, SSRF protections, and audit events
  are covered by automated tests.
- Scheduled publishing is repeatable and truthful under partial failures;
  scheduler invocation and retry behavior are documented.

### FP-08 — Implement provider-backed contact/email delivery boundary

Parent: AH-10/#12. Dependencies: FP-02 and FP-05.

Goal: replace local delivery-disabled behavior with a tested provider adapter
while keeping the application usable without credentials.

Acceptance criteria:

- SMTP configuration is server-only, validated, redacted, and never exposed
  to the client or logs.
- Contact, magic-link, and other legacy email workflows have deterministic
  success, timeout, rejection, retry, and unavailable-provider behavior.
- No submission reports success unless delivery or the documented local queue
  boundary actually accepts it; audit data contains no message secrets.

### FP-09 — Finish exhibits, collections, taxonomy, and ordering management

Parent: AH-11/#14. Dependencies: FP-04 and FP-06.

Goal: provide complete admin and public parity for native exhibits, exhibit
collections, platform collections, and portfolio taxonomy.

Acceptance criteria:

- Admin UI supports all legacy create/edit/delete/reorder flows, ordered media
  items, collection membership, comments-enabled settings, thumbnails, and
  status/visibility rules.
- Public and immersive collection/exhibit routes preserve ordering, metadata,
  media types, captions, poster images, and unavailable states.
- All collection item types identified in `docs/export-format.md` are either
  implemented or linked to a specifically approved child task; none silently
  disappear from exports.

### FP-10 — Complete artwork version, runtime, and capture parity

Parent: AH-11/#14 and AH-11a/#15. Dependencies: FP-04 and FP-09.

Goal: adapt the legacy artwork runtime and version workflows completely.

Acceptance criteria:

- Version create/edit/fork/current/delete, draft-attempt metadata, structured
  media references, validation status, and provenance preserve legacy
  invariants and ownership rules.
- Generated HTML/CSS/JavaScript renders in the approved sandbox with all
  referenced image, 3D, runtime, font, and other assets available to the
  piece and complete ZIP exports.
- Browser capture supports legacy canvas/scene modes and produces bounded
  validated PNG output with truthful unsupported-runtime errors.
- Runtime asset loading, CSP, iframe permissions, origin isolation, and
  failure recovery are tested without granting generated content parent
  session access.

### FP-11 — Complete immersive camera, audio, orientation, and accessibility behavior

Parent: AH-11a/#15. Dependencies: FP-10.

Goal: implement legacy immersive interaction capabilities, not merely
delegate permissions to an iframe.

Acceptance criteria:

- Camera, microphone, fullscreen, orientation, hand/navigation, audio/sonic,
  touch, keyboard, and reduced-motion behaviors are adapted per the legacy
  runtime catalog where supported by the browser.
- Permission prompt, denial, unavailable-device, insecure-context, browser
  incompatibility, and user-gesture states are explicit and usable.
- Automated device/browser doubles and visible-browser checks exercise the
  fallback paths; no unsupported capability claims success.

### FP-12 — Complete AI/provider workflows and accepted-result persistence

Parent: AH-11a/#15. Dependencies: FP-05, FP-09, and FP-10.

Goal: adapt generation, refinement, alt-text, text, and theme workflows while
preserving review-first and provenance behavior.

Acceptance criteria:

- Provider interfaces cover every legacy AI use case and supported profile;
  local doubles test success, timeout, rate limit, malformed response,
  provider failure, cancellation, and retry behavior.
- AI-generated piece versions, theme code, alt text, and text suggestions are
  previewed before acceptance; accepted results persist through the existing
  version/snapshot/audit schema with model/vendor/prompt provenance.
- Encrypted credential CRUD, key rotation/invalid configuration, provider
  selection, and rate limiting never expose plaintext credentials.
- Real provider calls remain disabled until each provider boundary receives
  explicit approval and configuration.

### FP-13 — Complete platform OAuth, token refresh, and human-initiated syndication

Parent: AH-10/#12 and AH-12/#16. Dependencies: FP-06, FP-08, and FP-12.

Goal: adapt all legacy platform connection adapters without making publishing
an automatic side effect.

Acceptance criteria:

- Bluesky, WordPress.com, self-hosted WordPress, Blogger, Substack, LinkedIn,
  Facebook, and Instagram adapter contracts are represented and tested with
  mocked provider responses.
- OAuth application configuration, authorization callbacks, token refresh,
  revocation, connection diagnostics, and encrypted credential handling have
  truthful error/retry behavior.
- An explicit admin action builds and sends the correct provider payload,
  records success/failure/external identifiers, is idempotent where required,
  and never publishes implicitly from post save or cron.
- Each external egress boundary has a separate approval record before live
  provider calls are enabled.

### FP-14 — Complete migration reconciliation and backup/restore verification

Parent: AH-12/#16. Dependencies: FP-03, FP-04, FP-06, FP-09, and FP-10.

Goal: prove that the rewrite can preserve live PHP/MySQL content and recover
it safely.

Acceptance criteria:

- A repeatable, idempotent, auditable import reconciles all 49 tables/590
  columns, including ownership, timestamps, slugs, redirects, drafts,
  versions, provenance, relationships, and soft deletes.
- LONGBLOB/media metadata hashes and all supported export/runtime references
  reconcile without using the production target for writes.
- Backup, restore, rollback, and interrupted-import behavior are exercised on
  the isolated local database; production credentials are never used by test
  commands.
- Any transform/sanitize/retire disposition is linked to the legacy source
  column and a criterion-tested reason.

### FP-15 — Full automated security, browser, and release gate

Parent: AH-12a/#17. Dependencies: FP-01 through FP-14 as applicable.

Goal: establish evidence that the local application is a secure, reproducible
MVP with no known parity-critical regressions.

Acceptance criteria:

- `npm install`, `npm run typecheck`, `npm run test`, `npm run build`, and
  `npm run dev`/automated dev smoke pass from a clean checkout.
- API, database, browser, accessibility, media, runtime, auth, rate-limit,
  CSRF, upload, error, and provider-failure suites run automatically and
  retain diagnostics on failure.
- Safety verification proves no secrets enter Git, bundles, archives, logs,
  or client responses.
- The result is labeled local-MVP readiness; Hostinger deployment, production
  database cutover, and domain reuse remain separate approvals.

## Existing-work and duplicate report

The following are evidence or partial coverage, not new child issues:
AH-03/#2 database isolation and local import; AH-06c/#5 configuration
boundaries; AH-07-mobile/#20 responsive shell coverage; AH-08/#9 local auth;
AH-10a/#13 initial feeds/search/scheduled publishing; and AH-11/#14 initial
artwork/export reads and writes. The proposed children target remaining
acceptance gaps and should link to those parent issues rather than duplicate
them.

Hostinger verification is a deployment-time verification boundary, not a
blocker for local parity work. It remains represented by AH-02/#1 and
AH-12c/#19 and produces no additional local implementation issue unless
account evidence reveals a concrete repository or topology defect.

## Dependency order

The recommended implementation order is FP-01/02 → FP-03/04/05 → FP-06/07/08
→ FP-09/10/11/12 → FP-13 → FP-14 → FP-15. This follows data ownership,
security boundaries, and public compatibility dependencies; it does not imply
that every issue must be implemented in one batch.

## Issue-vetting handoff

The repository task-distillation workflow reconciled this proposal against the
actual GitHub Issues tab, assigned final issue numbers, and linked the child
issues to their parents. No implementation agent was triggered and no parent
issue was closed or reopened.

## Read-only GitHub reconciliation

Checked 2026-08-31 with the authenticated GitHub connector against the exact
private repository `cfornesa/augment-humankind-react-node` (Issues enabled).
Issues #1–#47 were fetched individually; #48 is a merge pull request, and the
new parity audit issues are #49 and #50. The current issue set has 49 issues:
3 open (#19, #49, #50) and 46 closed. No existing issue state was changed
during this reconciliation.

### Existing coverage and required follow-ups

| Proposed work | Existing issue coverage | Reconciliation result |
|---|---|---|
| FP-01 public routes/canonical URLs | AH-07a/#7 open | Reuse as parent; create smaller route/canonical children after approval |
| FP-02 shell/forms/responsive states | AH-07/#6 open; AH-07-mobile/#20 closed | Reuse both as parents; create shell-content/form child only where uncovered |
| FP-03 CMS pages/integrity | AH-09/#10 open | Reuse as parent; split page editor, sections/order, and integrity if needed |
| FP-04 media lifecycle/attachments | AH-09a/#11 open | Reuse as parent; split attachment mapping from upload/delivery lifecycle |
| FP-05 auth/profile lifecycle | AH-08/#9 closed | Closed issue covers the approved local slice; propose follow-ups for magic-link delivery, provider lifecycle, and remaining profile UI |
| FP-06 blog/taxonomy/comments | AH-10/#12 open | Reuse as parent; split posts/categories from comments/reactions where acceptance is independent |
| FP-07 feeds/search/jobs | AH-10a/#13 closed | Closed issue covers the initial subset; propose follow-ups only for uncovered compatibility or operational behavior |
| FP-08 email delivery | No dedicated issue | New issue required after approval |
| FP-09 exhibits/collections management | AH-11/#14 closed | Closed issue covers initial reads/writes; propose children for remaining admin item/media/order parity |
| FP-10 artwork runtime/capture/exports | AH-11/#14 closed; AH-11a/#15 open | Reuse as parents; split runtime assets/capture from export gaps |
| FP-11 immersive device behavior | AH-11a/#15 open | Reuse as parent; split permission/fallback, interaction, and audio behavior if independently implementable |
| FP-12 AI workflows/persistence | AH-11a/#15 open | Reuse as parent; split provider boundary, accepted-result persistence, and each distinct use case |
| FP-13 OAuth/token refresh/syndication | AH-10/#12 and AH-12/#16 open | Propose a common lifecycle issue plus provider-specific children; no live egress is implied |
| FP-14 migration/backup/restore | AH-12/#16 open | Reuse as parent; split import reconciliation from backup/restore evidence if needed |
| FP-15 automated release gate | AH-12a/#17 open | Reuse as final gate; it must not be closed by narrow component tests |

### Proposed new-child candidates

These candidates were not represented by sufficiently specific existing
issues. They were approved and created by the task-distillation pass; final
titles, parent links, and numbering are recorded in the manifest below.

1. Complete magic-link email delivery and account-lifecycle behavior.
2. Implement provider-backed contact/form delivery with truthful failure paths.
3. Complete media-to-content attachment and cross-domain picker behavior.
4. Complete native exhibit and exhibit-collection admin item/media/order
   management.
5. Complete platform-collection item/media/order management and capture.
6. Complete runtime asset resolution and canvas/scene capture parity.
7. Complete immersive permission/fallback behavior for camera, microphone,
   fullscreen, orientation, touch, keyboard, and reduced motion.
8. Persist accepted AI piece/theme/alt-text/text results with provenance.
9. Implement common platform OAuth refresh/revocation/diagnostics lifecycle.
10. Implement and test each legacy syndication adapter against provider mocks;
    the distillation pass should split this into provider-sized issues where
    the adapter contracts are independent.
11. Complete uncovered page-feed, export-feed, search-ranking, and scheduled
    job compatibility behavior.
12. Complete migration backup/restore and interrupted-import recovery evidence.

The remaining proposed items are covered by open parent issues but should be
split into children only when their acceptance criteria represent independent
implementation and verification units. This avoids both duplicate issues and
the prior failure mode of treating a broad parent as complete because one
small slice passed.

## Route-comparison boundary

The legacy catalog contains both server-rendered browser paths and API/binary
paths. The rewrite intentionally serves browser paths through the Vite/React
shell and API/binary paths through Express, so a literal comparison of all
legacy paths against `apps/api/src/app.ts` reports false “missing” routes for
client-side paths. Route coverage must therefore be judged through the route
matrix, Vite fallback/redirect behavior, and API handler tests together. The
proposal does not create a route-gap issue from that invalid layer-only diff.

## Legacy controller coverage audit

The legacy controller surface was checked against the proposed work so that
admin-only functionality is not lost behind public-route parity:

| Legacy controller | Covered by | Remaining scope that must be explicit |
|---|---|---|
| `Admin/AuthController` | FP-05, FP-13 | Setup, magic-link, OAuth lifecycle, and admin session UX |
| `Admin/BlogAdminController`, `BlogCategoriesAdminController` | FP-06/07 | Calendar, category CRUD/order, reactions, and post sections |
| `Admin/FeaturesAdminController` | New child candidate | Feature registry, parent/child dependencies, and safe persistence |
| `Admin/FeedSourcesAdminController` | FP-07 | Source CRUD, ingest, pending moderation, and failure audit |
| `Admin/FormsAdminController` | FP-02, FP-08 | Form/field editor, validation, recipient configuration, delivery |
| `Admin/MediaController` | FP-04 | Every owner attachment, asset lifecycle, and binary safety |
| `Admin/NavigationController`, `PagesController` | FP-02, FP-03 | Ordering, system-page protection, sections, and stale writes |
| `Admin/PiecesAdminController` | FP-10/11/12 | Templates, versions, capture, generation, refinement, and provenance |
| `Admin/PlatformCollectionsAdminController`, `PortfolioController` | FP-09 | Exhibit/collection/item/media/category CRUD and ordering |
| `Admin/PlatformConnectionsAdminController` | FP-13 | Connection CRUD, OAuth apps, diagnostics, refresh, and publishing |
| `Admin/PublicCopyAdminController` | FP-02 | Complete stored copy inventory and safe editing |
| `Admin/SiteIdentityAdminController` | New child candidate | Site settings, assets, theme code, snapshots, and AI theme workflows |
| `Admin/TrashController` | FP-03, FP-04, FP-09, FP-10 | Cross-domain restore, purge, empty, and destructive confirmations |
| `Admin/UserProfilesAdminController` | New child candidate, FP-05/12 | Admin user/profile editing, keys, personas, AI settings, and photos |
| Public `ApiController`, content controllers | FP-01/02/06/07/09/10 | Route/API contracts and published-only behavior |
| Public `EmbedController`, `ImmersiveController`, `MediaServeController`, `OgController` | FP-01/04/10/11 | Sandbox/runtime, permissions, binary delivery, and generated images |

### Additional criterion-sized child candidates

14. Complete feature-flag registry administration: preserve parent/child
    dependencies, enable/disable semantics, feature-gated routes, and safe
    empty-database behavior; verify protected admin persistence and existing
    content visibility.
15. Complete site identity, theme, and site-asset administration: preserve
    settings, public-copy fields, LONGBLOB assets, executable theme code,
    snapshots, reset/revert, bounds, sanitization, and audit behavior; test
    the empty/default and rollback paths.
16. Complete admin user/profile and AI-settings management: preserve user
    editing, profile photos, style settings, AI personas, encrypted keys,
    vendor preferences, ownership, allowlisting, and safe redaction; verify
    all protected CRUD and failure paths.

These candidates are separate from FP-02, FP-05, and FP-12 because each has a
distinct legacy controller, data boundary, and acceptance surface. The
task-distillation pass should retain them as separate GitHub children unless
the existing Issues tab already contains an equivalent criterion-level issue.

## Created GitHub child-issue manifest

| Task | Issue |
|---|---|
| FP-01a | [#24](https://github.com/cfornesa/augment-humankind-react-node/issues/24) |
| FP-02a | [#21](https://github.com/cfornesa/augment-humankind-react-node/issues/21) |
| FP-03a | [#26](https://github.com/cfornesa/augment-humankind-react-node/issues/26) |
| FP-04a | [#22](https://github.com/cfornesa/augment-humankind-react-node/issues/22) |
| FP-05a | [#23](https://github.com/cfornesa/augment-humankind-react-node/issues/23) |
| FP-06a | [#28](https://github.com/cfornesa/augment-humankind-react-node/issues/28) |
| FP-06b | [#27](https://github.com/cfornesa/augment-humankind-react-node/issues/27) |
| FP-07a | [#30](https://github.com/cfornesa/augment-humankind-react-node/issues/30) |
| FP-08a | [#29](https://github.com/cfornesa/augment-humankind-react-node/issues/29) |
| FP-09a | [#31](https://github.com/cfornesa/augment-humankind-react-node/issues/31) |
| FP-09b | [#25](https://github.com/cfornesa/augment-humankind-react-node/issues/25) |
| FP-10a | [#32](https://github.com/cfornesa/augment-humankind-react-node/issues/32) |
| FP-11a | [#33](https://github.com/cfornesa/augment-humankind-react-node/issues/33) |
| FP-12a | [#34](https://github.com/cfornesa/augment-humankind-react-node/issues/34) |
| FP-13a | [#37](https://github.com/cfornesa/augment-humankind-react-node/issues/37) |
| FP-13b Bluesky | [#44](https://github.com/cfornesa/augment-humankind-react-node/issues/44) |
| FP-13c WordPress | [#45](https://github.com/cfornesa/augment-humankind-react-node/issues/45) |
| FP-13d Blogger | [#40](https://github.com/cfornesa/augment-humankind-react-node/issues/40) |
| FP-13e Substack | [#43](https://github.com/cfornesa/augment-humankind-react-node/issues/43) |
| FP-13f LinkedIn | [#46](https://github.com/cfornesa/augment-humankind-react-node/issues/46) |
| FP-13g Facebook | [#38](https://github.com/cfornesa/augment-humankind-react-node/issues/38) |
| FP-13h Instagram | [#39](https://github.com/cfornesa/augment-humankind-react-node/issues/39) |
| FP-14a | [#35](https://github.com/cfornesa/augment-humankind-react-node/issues/35) |
| FP-16a | [#36](https://github.com/cfornesa/augment-humankind-react-node/issues/36) |
| FP-16b | [#41](https://github.com/cfornesa/augment-humankind-react-node/issues/41) |
| FP-16c | [#42](https://github.com/cfornesa/augment-humankind-react-node/issues/42) |

## 2026-08-31 residual CMS parity audit

The follow-up comparison found two gaps not covered by the closed #21–#47
children. The legacy recycle bin supports cross-domain restore, purge, and
per-domain empty actions, while the rewrite UI explicitly disables bulk empty
operations. The legacy visitor shell also applies stored public-copy, color,
theme-code, footer, and custom runtime fields, while the rewrite currently
stores/administers those fields without applying them to visitor React output.

These are criterion-ready and reconciled as:

| Task | Issue | Dependency/order |
|---|---|---|
| FP-17a — Cross-domain CMS trash restore/purge/empty | [#49](https://github.com/cfornesa/augment-humankind-react-node/issues/49) | First; parent links AH-09/#10, AH-09a/#11, AH-10/#12, AH-11/#14 |
| FP-17b — Public copy/theme runtime application | [#50](https://github.com/cfornesa/augment-humankind-react-node/issues/50) | Second; parent links AH-07/#6, FP-02a/#21, FP-16b/#41 |

No existing issue duplicated either criterion. No code or tests were changed
by the audit.

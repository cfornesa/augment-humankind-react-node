# Issue-ready implementation roadmap

This is the criterion-ready source for actual GitHub Issues. It is not itself
the GitHub Issues tab and must be reconciled with issue URLs. Each issue is
scoped for the existing PM -> engineer -> QA workflow and should be created
with its listed dependencies. No issue requires Hostinger deployment during
local MVP work.

## Milestone 0 — Local foundation

### AH-06b — Keep the local workspace reproducible

Depends on: AH-06a. Owner: engineer; QA: repository verification.

Implement the documented root workflow for `npm install`, `npm run build`, and
`npm run dev`. Keep frontend and API ports independently configurable, avoid
loading the copied production `.env`, and document local setup. Acceptance:
the lockfile installs cleanly, the web build succeeds, the API health test
passes, the development command launches both processes, and shutdown does
not leave a project-owned process running.

### AH-06c — Establish local configuration and logging boundaries

Depends on: AH-06b. Owner: engineer; QA: security review.

Add safe configuration parsing, redacted startup diagnostics, request error
handling, bounded JSON payloads, and a clear distinction between readiness and
database connectivity. Acceptance: missing optional local configuration gives
truthful errors, secrets never appear in logs or bundles, and startup remains
database-independent until an explicitly named rewrite database is configured.

## Milestone 1 — Public parity foundation

### AH-07 — Implement the public application shell

Depends on: AH-06c, AH-04, AH-05. Owner: engineer; QA: browser/accessibility.

Implement the React shell, global layout, site settings, navigation, loading
and error states, responsive behavior, semantic HTML, keyboard access, and
reduced-motion behavior. Acceptance: the shell renders with empty and populated
development fixtures, has no console errors, and passes the agreed accessibility
checks.

### AH-07-mobile — Make the public shell genuinely mobile-responsive

Depends on: AH-07. Owner: engineer; QA: browser/accessibility. Verify and
harden the public shell at 320px, 375px, and 390px widths. Header navigation,
hero typography, buttons, cards, images, rich content, forms, long titles,
touch targets, keyboard focus, and representative empty/error/not-found states
must remain usable without clipping or horizontal scrolling. The narrow-width
audit is tracked as GitHub issue #20; it does not authorize a desktop redesign,
new dependencies, deployment, or API/schema changes.

### AH-07a — Implement canonical public routes and redirects

Depends on: AH-07 and explicit route-matrix review. Owner: engineer; QA: route
parity.

Implement approved public pages, canonical links, not-found behavior, and
permanent redirects for moved legacy routes. Acceptance: every implemented
route has an entry in `docs/route-matrix.md`; no route is removed without
approval; redirect and canonical URL tests cover representative legacy paths.

### AH-07b — Add the API boundary and typed client

Depends on: AH-06c and AH-07a. Owner: engineer; QA: API contract tests.

Define only the approved public API endpoints needed by the shell, with request
and response schemas, consistent errors, bounded payloads, and a typed web
client. Acceptance: `docs/api-compatibility-baseline.md` is updated before
contract changes; anonymous access and validation failures are tested.

## Milestone 2 — Identity and CMS

### AH-08 — Add sessions, authentication, and authorization

Depends on: AH-03, AH-07b, explicit session/OAuth approval. Owner: engineer;
QA: security/API tests.

Implement server-side sessions, secure cookies, CSRF protection, login/logout,
profiles, roles, admin authorization, rate limits, and protected-content
boundaries. Use local deterministic identity doubles until an OAuth provider is
approved. Acceptance: anonymous, authenticated, wrong-owner, unauthorized,
expired-session, CSRF, and rate-limit paths are tested.

### AH-09 — Implement CMS pages and drafts

Depends on: AH-03, AH-08, AH-07a. Owner: engineer; QA: migration/browser tests.

Implement page editing, drafts, publishing, system-page protections,
navigation ordering, optimistic/concurrency safeguards, and audit/provenance
records. Acceptance: ownership and admin rules are enforced server-side;
drafts cannot leak publicly; system pages cannot be deleted accidentally.

### AH-09a — Implement media management safely

Depends on: AH-03, AH-08, explicit media-storage decision. Owner: engineer;
QA: upload/security/browser tests.

Implement media metadata, bounded uploads, content inspection, ownership,
safe delivery, replacement/deletion rules, and migration handling for legacy
binary data. Acceptance: invalid content, oversized payloads, wrong-owner
access, and failed storage operations are covered; no upload is trusted by
filename or client MIME type alone.

## Milestone 3 — Publishing and discovery

### AH-10 — Implement blog content and comments

Depends on: AH-09. Owner: engineer; QA: API/browser tests.

Implement posts, categories, comments, moderation/status rules, publication
timestamps, and public rendering. Acceptance: drafts and scheduled content
remain private until eligible; authorization and validation failures are
truthful and tested.

The local forms boundary is included in this milestone: public display and
newsletter submission, protected form metadata/field management, and
admin-only recipient email configuration use the existing schema. SMTP/provider
delivery remains a separately approved external-service boundary.

### AH-10a — Implement feeds, search, and scheduled jobs

Depends on: AH-10, explicit job execution decision. Owner: engineer; QA:
contract/failure-path tests.

Implement feeds, bounded search, scheduled publishing, and idempotent job
execution. Use local doubles for external syndication. Acceptance: repeated
job execution is safe, failures are recorded without false success, and feed
URLs/content match approved compatibility behavior.

## Milestone 4 — Artwork and immersive features

### AH-11 — Implement artwork, versions, collections, and exports

Depends on: AH-09a, explicit schema and media decisions. Owner: engineer; QA:
migration/API/browser tests.

Implement artwork records, version/provenance history, collections, ownership,
and approved export formats. Acceptance: version history is append-safe,
ownership is enforced, exports are bounded, and legacy records reconcile.

### AH-11a — Add AI and immersive boundaries

Depends on: AH-11, explicit provider and browser-capability decisions. Owner:
engineer; QA: provider-failure/accessibility/browser tests.

Implement deterministic AI/refinement doubles, provider boundary interfaces,
camera/audio permission states, immersive surfaces, reduced motion, and
truthful unavailable-device behavior. Acceptance: no provider is called in
local tests, permission denial is usable, and failures never fabricate success.

## Milestone 5 — Migration and release readiness

### AH-12 — Build repeatable legacy migration and reconciliation

Depends on: AH-03, AH-09, AH-09a, AH-10, AH-11. Owner: engineer; QA: migration.

Implement versioned SQL migrations, controlled legacy import, idempotence,
foreign-key/ownership checks, media hashes, timestamps, slugs, redirects,
drafts, versions, and provenance reconciliation. Acceptance: imports target
only the rewrite database, repeat safely, produce an auditable report, and
never use the copied production `.env`.

### AH-12a — Complete security, browser, backup, and release verification

Depends on all prior milestones. Owner: QA; engineer fixes findings.

Run the full API, migration, browser, accessibility, security, backup/restore,
and failure-path checklist from `docs/testing-strategy.md`, `docs/security-model.md`,
and `docs/acceptance-matrix.md`. Acceptance: local secure MVP is reproducible,
no known critical issue remains, and release artifacts contain no secrets.

### AH-12b — Reconcile and maintain the GitHub issue set

Depends on AH-12a and repository-access verification. Owner: PM.

Reconcile this roadmap against the existing repository, create the issue set,
preserve history and issue labels, and verify GitHub Actions or equivalent
checks. No Hostinger deployment or domain cutover is included.

### AH-12c — Validate Hostinger deployment readiness

Depends on AH-12b and account-specific hPanel evidence. Owner: PM + engineer;
QA: deployment verification.

Validate Node runtime, build/start commands, environment variables, logs,
restarts, backups, MySQL access, cron, and React/API topology using redacted
account evidence. Hostinger is production-only for this account, so the
acceptance gate is documented/local readiness first and controlled production
validation only after explicit deployment authorization; a separate
non-production target is not assumed.

### AH-13 — Evaluate Replit as a scalable publication target

Tracked in [GitHub #51](https://github.com/cfornesa/augment-humankind-react-node/issues/51).
Depends on AH-12a and AH-12b. Compare Hostinger Node + existing MySQL, Replit
Autoscale/Reserved VM plus its supported production database, and Appwrite
Cloud using account-specific evidence. Scalability, portability, and security
are first-class criteria alongside cost, persistence, media, domains, logs,
restarts, health checks, scheduled jobs, and database lifecycle. No deployment,
vendor adoption, schema change, or production data write is included.

### AH-14 — Plan and verify reversible migration of existing MySQL content

Tracked in [GitHub #52](https://github.com/cfornesa/augment-humankind-react-node/issues/52).
Depends on AH-13 and the completed AH-12 local migration machinery. Inventory
and preserve exact pages, sections, navigation, copy, styles/themes, media,
slugs, redirects, versions, and approved content. Define in-place versus
separate-database operation, rehearse sanitized export/import against
disposable data, compare content/media/style hashes and renderings, prove
rollback/idempotence, and prepare a cutover checklist. No production
migration or domain cutover is included.

## Residual CMS parity follow-ups — 2026-08-31

The read-only comparison with the sibling PHP application found two gaps after
reconciling the closed full-parity children:

### FP-17a — Complete cross-domain CMS trash restore, purge, and empty workflows

Tracked in [GitHub #49](https://github.com/cfornesa/augment-humankind-react-node/issues/49).
The legacy `Admin/TrashController` supports every soft-deleted CMS/media type
and per-domain empty actions; the rewrite's React recycle bin still disables
bulk emptying and only exposes page permanent deletion. The issue contains the
complete criterion matrix, safety constraints, and disposable-database/browser
verification requirements. Implemented and QA-passed on 2026-08-31; the issue
was closed after focused API, typecheck, and build verification.

### FP-17b — Apply persisted public copy, theme tokens, and theme code in the React runtime

Tracked in [GitHub #50](https://github.com/cfornesa/augment-humankind-react-node/issues/50).
The rewrite has admin storage and editing boundaries, but the visitor shell
does not yet consume the persisted public-copy structure or active theme CSS,
HTML, JS, and tokens. The issue contains the required runtime security
boundary and browser/accessibility verification requirements. It remains open
and dependency-blocked pending an explicit security/public-runtime boundary
decision; no implementation has started.

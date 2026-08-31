# AH-04/AH-05 Decision Matrix

The machine-readable inventory is complete, but the following decisions still
require explicit human/PM review before the dependent parity work is treated
as fully approved. This document is supplemental; the canonical crosswalk
remains `docs/behavior-crosswalk.md`.

## Full-parity direction

The legacy PHP application, its source handlers, schema, and connected
production data are the blueprint for the rewrite. Every legacy capability is
therefore an implementation target for React/Node adaptation unless the owner
explicitly approves a later deferral or retirement. A `Pending` route or
evidence field means that React/Node implementation and verification work
remains; it does not mean that the capability is impossible or outside the
full-CMS-parity goal.

The live database remains a guarded read-only reference. Write behavior,
migrations, and tests use the imported local rewrite database and disposable
test database. Provider-dependent, scheduler-dependent, or browser-dependent
features must have local deterministic boundaries and truthful fallbacks, but
their user-facing capability remains part of the parity target.

1. **Live-only `art_piece_categories` table**
   - Working position: preserve it as a source relationship. Provenance is
     confirmed by `legacy/scripts/apply-portfolio-taxonomy-schema.php` and
     the matching setup-manifest step, including the legacy `category_id`
     backfill.
   - Alternatives: retire it, merge it into another taxonomy, or redesign the relationship.
   - Evidence: source migration/handler provenance is recorded; isolated-target
     relationship tests remain part of AH-12 migration QA.
   - Owner: PM + engineer.
2. **Public route compatibility**
   - Working position: preserve declared legacy URLs and add only approved rewrite rows.
   - Alternatives: redirect, retire, or redesign a route.
   - Evidence needed: route-by-route source handler/status/content-type evidence and URL approval.
   - Owner: PM.
3. **Public API response contracts**
   - Working position: preserve approved read contracts and redesign internals only.
   - Alternative: change response shape or status semantics.
   - Evidence needed: contract fixtures, consumer review, and explicit API approval.
   - Owner: PM + engineer.
4. **Authentication/provider boundary**
   - Working position: preserve user capability with local deterministic identity doubles.
   - Alternatives: OAuth, magic-link, SMTP, or another provider.
   - Evidence needed: provider decision, secret-handling plan, and failure-path tests.
   - Owner: human + PM.
5. **Media storage and delivery**
   - Working position: preserve media fidelity with inspected, bounded local handling.
   - Alternative: object storage, CDN, or another delivery boundary.
   - Evidence needed: LONGBLOB/source relationship review, ownership tests, and deployment limits.
   - Owner: human + engineer.
6. **Scheduled jobs and syndication**
   - Working position: preserve behavior with protected local jobs and human-initiated external actions.
   - Alternatives: Host cron, a queue, or automatic provider delivery.
   - Evidence needed: idempotency/failure evidence plus Hostinger/runtime approval.
   - Owner: human + PM.
7. **Camera/audio/immersive behavior**
   - Working position: preserve truthful permission and unavailable-device states.
   - Alternatives: defer, redesign, or add runtime libraries/vendors.
   - Evidence needed: browser permission, cleanup, fallback, and reduced-motion evidence.
   - Owner: human + PM.

## AH-05 disposition register

The following register is the criterion-level PM result for the complete
inventory. “Preserve boundary” means the capability remains an implementation
target while the named provider, browser, or deployment evidence is collected;
it is not a retirement decision or permission to silently omit behavior.

| Inventory capability | Disposition | Evidence / approval boundary |
|---|---|---|
| Public shell, pages, navigation | Preserve | `docs/route-matrix.md`, canonical/redirect tests, approved React/Node local stack |
| Site settings and themes | Preserve | Existing `site_settings`/theme tables, protected API tests, no schema redesign |
| Authentication, profiles, admin roles | Preserve | Session/CSRF/role tests; local server-side session architecture approved |
| CMS editing, drafts, system pages | Preserve | Page/section/version tests and existing legacy routes; ownership/concurrency remain implementation criteria |
| Media and profile photos | Preserve | Existing LONGBLOB schema, inspection/ownership tests, attachment work tracked by #22 |
| Blog, categories, comments, feeds | Preserve | Public/admin API and feed tests; provider delivery is separate from local persistence |
| Scheduled publishing/feed refresh | Preserve boundary | Idempotent local job tests; Host scheduler capacity remains #1/#19 evidence |
| Syndication | Preserve boundary | Human-initiated behavior retained; each provider adapter requires its linked issue and credentials |
| Artwork, versions, exhibits, collections | Preserve | Legacy schema/route inventory and local ordering/version/export tests |
| AI generation/refinement | Preserve boundary | Deterministic local provider boundary and failure tests; external credentials require approval |
| Camera/audio/immersive behavior | Preserve boundary | Permission/fallback/reduced-motion criteria retained; browser/device evidence remains #15/#33 |
| Platform-only migration tooling | Retire from runtime | Migration knowledge is retained in docs; no platform-specific runtime surface is required |
| Inherited Django/animation plan | Retire | Replaced by `_docs/tasks.md`; no unrelated actionable plan remains |
| Shared PHP/React MySQL coexistence | Preserve | Explicit `DB_*` runtime and bounded pool implemented by INFRA-01/#47 |

This register satisfies the AH-05 classification criteria: every capability has
one disposition, each disposition names its route/schema/API/provider evidence
or approval boundary, and uncertain camera/audio/immersive/export/provider
behavior remains explicit follow-up evidence rather than an unrecorded gap.
AH-05 is therefore PM-complete; implementation of preserved capabilities
continues through the linked issues in dependency order.

## Approvals already recorded

The following conversation approvals are bounded implementation approvals,
not a blanket approval of every legacy route or external integration:

- The local React/Vite, Node/Express, TypeScript, and MySQL stack is approved
  for the local MVP.
- The first public read API surface is approved, including the eight listed
  category-feed GET routes with anonymous, published-only, bounded behavior
  and bounded error responses.
- The approved local media contract includes same-origin rendering and the
  admin-protected confirmation, replacement, soft deletion, and permanent
  deletion operations against the existing MySQL `LONGBLOB` schema.
- The two admin API routes and the media-rendering contract were explicitly
  approved for implementation.
- Hostinger deployment, domain cutover, new provider credentials, and social
  sharing remain deferred.

These approvals should be used as evidence for the corresponding rows above;
they do not replace the remaining review of unapproved public URLs, migration
dispositions, provider boundaries, or deployment operations.

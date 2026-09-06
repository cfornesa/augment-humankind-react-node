# Current backlog-session handoff — 2026-09-05

Scope: open issues only; all closed issues stay closed. Current complete
manifest and triage: `docs/task-distillation.md`. Full acceptance definitions:
`docs/github-issues.md` and each GitHub issue. Task map: `_docs/tasks.md`.

Order: **#54 → #55 → #56 → #57 → #58 → #53 (later release gate)**.

- #54: OPEN; PM re-grooms complete PostgreSQL schema/compatibility/harness and
  dataset criteria, then engineering and QA. A Replit account is not needed for
  disposable local PostgreSQL. Prior adapter smoke does not close this issue.
- #55: PROPOSED, depends on #54; complete local/web/browser/database CI gates.
- #56: PROPOSED, depends on #54/#55; integrated artwork authoring parity.
- #57: PROPOSED, depends on #56; bounded plan → preview → approve creation and
  targeted layer/region editing, reusing existing versions/provider boundaries.
- #58: PROPOSED, depends on #54/#55; combined blog/search control parity.
- #53: OPEN, deployment verification-boundary; retain local QA and wait for the
  separately authorized release evidence window after local work.

Distillation completed without application changes or new QA claims. Next
implementation action is PM grooming for #54. Keep each issue active through
engineer/QA/reconciliation and verified remote closure before selecting another.
Historical handoffs below are evidence only; their old “open” wording is not
current status. No issue was closed or reopened in this pass.

---

## Historical backlog-session records

# Backlog-session manifest — 2026-08-30

Project: `cfornesa/augment-humankind-react-node`

The session was invoked for the complete backlog. Issues are processed one at
a time; #47/INFRA-01 was completed first. The remaining open issue inventory
was fetched from the authenticated GitHub repository and is ordered by
dependency, then backlog order.

## Complete-backlog audit — 2026-09-01

## Current backlog-session run — 2026-09-01

Authenticated GitHub discovery found four remaining open issues in this
repository. They are ordered by dependency and backlog order. The worktree
was already dirty in documentation/memory files before this run; those files
are user-owned pre-existing changes and were preserved. No application code,
dependency, schema, production database, or deployment state was changed.

| Issue | URL | Backlog entry | Dependencies | Scope | Status | Blocker class / follow-up issue | Owner / next action |
| --- | --- | --- | --- | --- | --- | --- | --- |
| #51 | [AH-13](https://github.com/cfornesa/augment-humankind-react-node/issues/51) | AH-13 in `_docs/tasks.md` | User-approved Replit/PostgreSQL direction | Replit runtime and local deployment contract | closed / QA PASS | No implementation blocker; account-specific observations are later deployment evidence | Reconciled: GitHub closed after QA PASS |
| #52 | [AH-14](https://github.com/cfornesa/augment-humankind-react-node/issues/52) | AH-14 in `_docs/tasks.md` | #51 contract complete, local migration machinery | Reversible content migration rehearsal | closed / QA PASS | No platform-selection blocker; final PostgreSQL execution is #54-linked follow-up | Reconciled: GitHub closed after QA PASS |
| #53 | [AH-16](https://github.com/cfornesa/augment-humankind-react-node/issues/53) | AH-16 in `_docs/tasks.md` | #51 contract grooming | Portable Replit runtime and split-origin boundary | handed-off / verification-bound | Deployment-account evidence is a later production-readiness gate | Replit deployment QA: verify published runtime/restart/rollback matrix |
| #54 | [AH-15](https://github.com/cfornesa/augment-humankind-react-node/issues/54) | AH-15 in `_docs/tasks.md` | #51 contract complete, #52 migration mapping | PostgreSQL compatibility | handed-off / verification-bound | Full disposable application-dataset PostgreSQL route/concurrency/parity gate | Replit data QA: run isolated PostgreSQL dataset checks |

The four-issue run now has #51 and #52 reconciled closed after engineering and
QA. #54 is verification-bound and #53 is in QA; #19
is closed as not planned and moved to durable memory as historical Hostinger
context.

Authenticated GitHub discovery found one remaining open issue in this
repository: [#50](https://github.com/cfornesa/augment-humankind-react-node/issues/50).
All other repository issues discovered in the audit are closed; issues from
other accessible repositories were excluded. The worktree was clean before
session edits (`main...origin/main [ahead 2, behind 1]`).

| Issue | URL | Backlog entry | Dependencies | Scope | Status | Blocker class / follow-up issue | Owner / next action |
| --- | --- | --- | --- | --- | --- | --- | --- |
| #50 | [FP-17b](https://github.com/cfornesa/augment-humankind-react-node/issues/50) | FP-17b in `_docs/tasks.md`; runtime follow-up to FP-16b/#41 | Approved security/public-runtime boundary | Persisted public copy, theme tokens/mode, and bounded custom CSS/HTML/JS visitor runtime | completed | No remaining blocker; bounded opaque-origin sandbox/CSP boundary documented and verified | Reconciled: QA PASS posted, GitHub issue closed, local task map updated; no next action |

PM and QA comments were posted to GitHub #50. Engineering implemented the
approved boundary and committed the scoped result. QA recorded `## QA: PASS`
with criterion-level API, browser, accessibility, security, and full-suite
evidence. GitHub #50 was closed and verified remotely.

## Issue completion — FP-17b/#50

Status: completed after PM grooming, engineering, QA, and reconciliation. The
approved public runtime applies bounded copy and theme tokens in the parent
shell, while custom CSS/HTML/JS stays in an opaque-origin sandbox with
restrictive CSP and truthful fail-closed behavior. API/browser/security and
full repository checks passed; memory and compatibility docs were updated.
QA PASS was posted to GitHub #50, the issue was closed with `completed`, and
the closed state was verified remotely. No shared/production database writes
were performed.

| Issue | Title | Initial status | Order/dependency note |
|---:|---|---|---|
| 1 | AH-02 Hostinger runtime and operations evidence | completed | user-supplied Cloud Startup/account evidence and open-question record; GitHub #1 closed |
| 4 | AH-05 capability classification | completed | disposition register and QA pass |
| 6 | AH-07 public shell foundation | completed | shell/browser/accessibility QA pass |
| 7 | AH-07a public routes/canonical parity | completed | route/canonical/redirect QA pass |
| 10 | AH-09 CMS and media foundation | completed | CMS integrity and QA pass; media lifecycle remains #11 |
| 11 | AH-09a media lifecycle | completed | ownership migration and lifecycle QA pass; GitHub #11 closed; cross-domain attachment work completed in #22 |
| 12 | AH-10 blog/comments/rendering | completed | QA PASS; child blog/moderation/feed/provider work reconciled; local rich-rendering browser evidence verified |
| 15 | AH-11a AI/immersive boundaries | completed | child issues #32/#33/#34/#42 completed; provider-free browser/device boundary verified |
| 16 | AH-12 migration/reconciliation | completed | guarded 41-table/3,594-row local parity rehearsal and full reconciliation passed; GitHub #16 closed |
| 17 | AH-12a release verification | completed | local release gate passed; external browser/provider/Hostinger evidence remains separate |
| 21 | FP-02a shell/forms/responsive completion | handed_off | managed-form checkbox rendering/submission increment complete; full multi-viewport/browser evidence remains |
| 24 | FP-01a route/canonical completion | completed | route/canonical QA and reconciliation recorded below |
| 22 | FP-04a media attachments/picker | completed | owner-by-owner attachment matrix, confirmed-only pickers, lifecycle coverage, local parity reconciliation, and browser/API QA passed; GitHub #22 closed |
| 23 | FP-05a magic-link/account lifecycle | completed | QA PASS, GitHub #23 closed, local mail capture, token lifecycle, sessions, and concurrent rate limiting verified |
| 25 | FP-09b platform collections | handed_off | item-order increment complete; remaining ownership and browser evidence |
| 28 | FP-06a blog/posts/categories/calendar | completed | QA PASS, GitHub #28 closed, post/category/section/calendar acceptance verified |
| 27 | FP-06b comments/moderation/reactions | completed | QA PASS, GitHub #27 closed, comment/moderation/reaction acceptance verified |
| 26 | FP-03a CMS page/section workflows | handed_off | conditional form-section editor increment complete; broader CMS/browser evidence remains |
| 29 | FP-08a provider-backed email delivery | completed | QA PASS, GitHub #29 closed, server-only SMTP, truthful delivery, transient retry, and fail-closed behavior verified |
| 30 | FP-07a feeds/search/import/jobs | completed | QA PASS, GitHub #30 closed, feed/search/import/job acceptance verified |
| 31 | FP-09a native exhibits/collections | completed | QA PASS, GitHub #31 closed, exhibit/collection CRUD, ordered media, metadata, assignments, archived status, and authorization verified |
| 32 | FP-10a artwork runtime/capture/export | completed | QA PASS; sandbox runtime asset rendering and guarded PNG capture verified; GitHub #32 closed |
| 33 | FP-11a immersive permissions/interactions | completed | QA PASS; fallback classification, stream cleanup doubles, and visible controls verified; GitHub #33 closed |
| 38 | FP-13g Facebook syndication | completed | QA PASS, GitHub #38 closed, mocked adapter lifecycle, explicit publishing, idempotence, and secret safety verified |
| 34 | FP-12a accepted AI result persistence | completed | QA PASS, GitHub #34 closed, review-first persistence, provenance, retries, cancellation, and secret safety verified |
| 39 | FP-13h Instagram syndication | completed | QA PASS, GitHub #39 closed, mocked adapter lifecycle, explicit publishing, media validation, and secret safety verified |
| 37 | FP-13a common platform OAuth | completed | QA PASS, GitHub #37 closed, shared OAuth lifecycle, encryption, diagnostics, and local provider doubles verified |
| 35 | FP-14a migration backup/recovery | completed | guarded local recovery and 49-table source reconciliation verified; GitHub closed after PR #48 evidence |
| 36 | FP-16a feature-flag administration | completed | QA PASS, GitHub #36 closed, authenticated persistence/dependency/audit verification complete |
| 41 | FP-16b site identity/theme/assets | completed | QA PASS, GitHub #41 closed, identity/theme/assets acceptance verified |
| 42 | FP-16c users/profiles/AI settings | completed | QA PASS, GitHub #42 closed, admin CRUD/redaction/ownership acceptance verified |
| 45 | FP-13c WordPress syndication | completed | implementation and QA evidence published in PR #48; GitHub closed |
| 40 | FP-13d Blogger syndication | completed | implementation and QA evidence published in PR #48; GitHub closed |
| 44 | FP-13b Bluesky syndication | completed | implementation and QA evidence published in PR #48; GitHub closed |
| 43 | FP-13e Substack syndication | completed | implementation and QA evidence published in PR #48; GitHub closed |
| 46 | FP-13f LinkedIn syndication | completed | implementation and QA evidence published in PR #48; GitHub closed |
| 47 | INFRA-01 shared MySQL concurrency | completed | closed before this manifest run |

Terminal-status rule: an issue remains open on GitHub when it is
dependency-blocked, verification-bound, or handed off; its local manifest
status must still record the exact owner and next action. No later issue may
be selected until the active issue reaches one of those terminal local states.

## Superseded issue handoff — AH-02/#1

Historical status before the user supplied account-specific Cloud Startup
evidence. This handoff was superseded by the completion entry below; GitHub
issue #1 is closed. Hostinger is retained only as current-PHP hosting context;
it is not the rewrite deployment target.

## Issue handoff — AH-05/#4

Status: completed after PM/QA documentation pass. The disposition register in
`docs/ah04-ah05-decision-matrix.md` explicitly classifies every inventory
capability, names its evidence or approval boundary, and preserves uncertain
camera/audio/immersive/export/provider work as linked follow-up rather than
leaving it unclassified. QA evidence: `git diff --check`, repository safety,
and discovery inventory verification pass; no implementation or dependency
blocker remains. Next issue: AH-07/#6.

## Issue completion — AH-07/#6

Status: completed after the scoped shell implementation and browser QA pass.
The shell renders populated, empty, loading, and not-found states; supports
keyboard focus and a skip-to-main link; remains within the viewport at 375px;
and produced no visible console errors on a clean browser load. Broader route
parity remains in AH-07a and dependent issues. Next issue: AH-07a/#7.

## Issue completion — AH-07a/#7

Status: completed after route-parity implementation and QA. The route matrix,
redirect verifier, canonical browser evidence, bounded 404 behavior, and
no-removal review all passed. Next issue: AH-09/#10.

## Issue completion — AH-09/#10

Status: completed after API and browser-boundary QA. Server-side admin
authorization, ownership attribution, draft privacy, system-page protection,
navigation/section ordering, optimistic page conflicts, and audit retention
passed. The unauthenticated editor now reports `authentication_required`.
Media upload lifecycle remains explicitly scoped to AH-09a/#11.

## Issue completion — AH-09a/#11

Status: completed after criterion-level QA. Server-side inspection, bounded
uploads, replacement, confirmation, deletion, delivery, and disposable local
MySQL lifecycle tests pass. The additive local `media_files.owner_user_id`
migration is applied and new native media creation paths stamp the authenticated
owner; non-admin/wrong-owner mutation attempts are denied by the server-side
media-admin boundary. The production MySQL database for augmenthumankind.com
remained read-only and authoritative throughout this local increment. The
remaining cross-domain attachment behavior is explicitly tracked by child #22.
Next issue: AH-10/#12.

## Issue completion — AH-10/#12

Status: complete. The post/category/comment/public-rendering and
publication-timestamp criteria pass, including disposable local MySQL
publication integration. Child issues #27–#31, #34, and #37–#46 were
reconciled independently. The local browser verified the published blog
listing and rich HTML post rendering; the full API suite, typecheck, build,
safety, discovery, and diff gates pass. GitHub issue #12 is closed as
COMPLETED. Next issue: AH-11a/#15.

## Issue completion — AH-11a/#15

Status: complete within the approved provider-free local boundary. Child
issues #32, #33, #34, and #42 are closed and their implementation/QA evidence
is reconciled. Deterministic AI validation and review-first persistence,
truthful device permission/unavailable states, stream cleanup, isolated
runtime fallbacks, and reduced-motion CSS behavior are implemented. The local
browser visibly exposed the immersive controls and user-gesture state with no
console errors; automated API/device-double/typecheck/build/safety/discovery
gates passed. Real provider credentials, hardware-specific permissions, and
deployment evidence remain explicitly out of scope. GitHub issue #15 is
closed as COMPLETED. Next issue: AH-12/#16.

## Issue completion — AH-12/#16

Status: complete within the approved local coexistence boundary. Versioned
local migrations are ordered, checksum-protected, and idempotent. The guarded
allowlist rehearsal refreshed 41 non-sensitive comparable tables and 3,594
rows into loopback `local_augment` from read-only source access. Reconciliation
passed with zero missing/unexpected tables, schema differences, row-count
differences, content-digest differences, foreign-key differences, or media
byte-hash differences. Chunked binary writes preserve source timestamps and
JSON values are serialized safely. No production migration or shared-source
write was performed. GitHub issue #16 is closed as COMPLETED. Next issue:
AH-12a/#17.

## Issue handoff — AH-12a/#17

Status: handed-off / release-gate dependency. The reproducible local checks
pass where applicable, but complete release evidence waits for all domain
issues and backup/recovery rehearsal. No production deployment or migration
was performed. Next issue: #51 under the approved Replit/PostgreSQL path.

## Issue completion — FP-02a/#21

Status: completed after shell/forms/responsive QA. Database-backed settings,
copy, navigation, forms, and profile-facing boundaries are wired; contact and
newsletter validation, unavailable configuration, success/error states, and
duplicate-safe newsletter behavior are covered. Browser evidence covers
320/375/390px, contact, empty/loading/not-found states, touch targets,
keyboard focus, reduced motion, and no document overflow. GitHub issue #21 is
closed. Next issue: FP-01a/#24.

## Issue completion — FP-01a/#24

Status: completed after route and canonical parity QA. The route inventory,
route matrix, approved rewrite rows, and handler inventory reconcile exactly;
permanent redirects, SPA fallback, bounded API 404 behavior, canonical links,
and published-only route boundaries passed. GitHub issue #24 is closed. Next
issue: FP-04a/#22.

## Issue completion — AH-02/#1

Status: completed after PM/QA documentation and evidence reconciliation. The
user confirmed Cloud Startup, the `New Website` Node/React workflow, repository
assignment, Node `20.x`, secret environment variables, reuse of the existing
production MySQL database, and automatic deployment from the working
`node-portfolio` reference. Its checked-in deployment shape records
`npm install`, `server.bundle.js`, and `node server.bundle.js`; the supplied
Hostinger screenshot records daily backups, runtime logs, database access, and
the observed resource/performance panels. Restart/redeploy internals, cron
execution, import limits, and final process topology are historical Hostinger
context only; they are not rewrite acceptance work. GitHub issue #1 was closed
after QA PASS.

## Issue completion — FP-13h/#39

Status: complete for the local Instagram adapter boundary. The local Instagram adapter contract
and provider-failure tests are present, with explicit admin-triggered
publishing semantics and no live egress. Completion requires the common
platform OAuth/token lifecycle in FP-13a/#37, approved Instagram application
configuration, and authenticated provider verification remain separate
external work. No shared/live database writes or provider calls were used.
QA PASS was posted to GitHub, issue #39 was closed as COMPLETED, and closure
was verified remotely.

## Issue completion — FP-13a/#37

Status: complete for the provider-neutral boundary. The local common OAuth lifecycle
implements signed, expiring, replay-protected state; callback exchange and
profile normalization for the configured identity providers; encrypted OAuth
application metadata; authenticated platform-connection callbacks with
encrypted token upsert, metadata sanitization, duplicate safety, and audit;
redacted connection diagnostics; token refresh; and revocation with explicit
unsupported-provider errors. Protected refresh and revoke operations persist
only encrypted token material and audit outcomes. Local OAuth and API tests
pass without provider calls.

Remaining work is provider-specific platform OAuth for the syndication
providers (including Instagram, LinkedIn, WordPress.com, and Blogger),
approved application/redirect configuration, and authenticated remote callback
and provider verification remain separate dependent work. QA PASS was posted
to GitHub, issue #37 was closed as COMPLETED, and closure was verified
remotely.

## Issue completion — FP-13g/#38

Status: complete for the local Facebook adapter boundary. The local Facebook adapter contract
and provider-failure tests are present, with explicit admin-triggered
publishing semantics and no live egress. Completion requires the common
platform OAuth/token lifecycle in FP-13a/#37, approved Facebook application
configuration, and authenticated provider verification remain separate
external work. No shared/live database writes or provider calls were used.
QA PASS was posted to GitHub, issue #38 was closed as COMPLETED, and closure
was verified remotely.

## Issue increment — FP-05a/#23

The existing local login UI and hashed verification-token primitives were
verified with route-level tests for normalized issuance, invalid input,
member/admin context enforcement, single-use consumption, session creation,
admin allowlisting, and bounded failures. This increment replaces the
magic-link process-local rate limiter with a transaction-backed MySQL limiter
using keyed row locking in the project-owned `rewrite_rate_limits` table, so
concurrent Node workers share the same request window without race-prone
decisions. The migration was applied only to local database
`local_augment`; 32 concurrent read probes used the configured pool without
exhaustion, and the dedicated 12-request verifier produced exactly 5 allowed
and 7 limited results. Focused repository coverage passed 42 tests and the
complete API suite passed 168 tests with 7 expected skips. Production mail
delivery and provider-backed failure/browser evidence remain open. GitHub
QA PASS was posted to GitHub, issue #23 was closed as COMPLETED, and closure
was verified remotely. Live SMTP remains explicitly out of scope.

## Issue increment — FP-06b/#27

Reaction moderation route coverage now verifies authentication, pagination,
CSRF, permanent deletion, and not-found behavior. The complete API suite
passed 128 tests with 7 expected skips. GitHub issue #27 remains open for
remaining portfolio/browser parity evidence.

## Issue completion — FP-08a/#29

The Node application has a native SMTP transport with bounded connection,
authentication, timeout, transient retry, and provider rejection handling.
Magic-link and managed contact-form delivery are wired to the same configured
sender, and production configuration rejects missing or insecure SMTP
settings. SMTP transport tests and the full API suite pass. Real provider
credentials and deployment/browser evidence remain external verification
boundaries; no credentials are available or required for local tests. QA PASS
was posted to GitHub, issue #29 was closed as COMPLETED, and closure was
verified remotely.

## Issue completion — FP-07a/#30

The issue-defined feed, search, import, and job surface is implemented locally:
Atom/JSON Feed/mf2 and legacy export/category/page aliases are covered with
escaping, canonical metadata, bounds, and published-only tests; cross-content
search has bounded pagination and stable ordering; feed ingestion is
SSRF-safe, size-bounded, idempotent, pending-review first, and records source
status/audit failures; scheduled publishing is secret-protected, conditional,
audited, and safe to repeat. Full API verification passes. No additional safe
implementation gap was found in this issue; live remote feed/provider and
deployment scheduling proof remain verification boundaries. GitHub issue #30
remains open for that evidence.

## Issue completion — FP-10a/#32

Status: complete. Attached image, model, audio, and other media references are
resolved into the isolated `srcDoc` runtime and rewritten into bounded
self-contained ZIP paths. Runtime media is preloaded and inlined as bounded
data URLs for opaque-origin rendering; capture and thumbnail paths accept only
validated bounded PNG data and return truthful unsupported/failure responses.
The browser loaded artwork #123, confirmed the `allow-scripts` sandbox, and
confirmed a media asset rendered. Artifact, runtime, API, typecheck, build,
safety, discovery, and diff gates pass. GitHub issue #32 is closed as
COMPLETED.

## Superseded issue handoff — FP-11a/#33 (historical increment)

Immersive controls now expose explicit secure-context, unavailable-device,
denied-permission, user-gesture, fullscreen, orientation, and reduced-motion
states. Camera and microphone tracks are stopped on explicit stop, replacement,
unmount, and isolated iframe failure; the iframe remains sandboxed and receives
only the declared capability permissions. Typecheck, production build, diff,
and full API regression pass. Automated real-browser/device doubles and
hardware-specific visible checks remain a browser capability boundary; no new
runtime vendor was introduced. This historical checkpoint was superseded by
the completed device-double and browser verification; GitHub issue #33 is
closed as COMPLETED.

## Issue completion — FP-12a/#34

AI generation is review-first and feature-gated. Accepted results are
field-scoped and persist only after explicit confirmation for themes, artwork
alt text, media titles/alt text, page sections, blog post sections, native
exhibit text, and platform-collection text. Prompt/result provenance is stored
as bounded hashes and lengths with vendor/model/actor metadata; secrets and
prompt bodies are not persisted. Provider cancellation follows request abort,
retry behavior is bounded, and invalid responses never report success. Full
API, typecheck, build, discovery, diff, and safety verification pass. QA PASS
was posted to GitHub, issue #34 was closed as COMPLETED, and closure was
verified remotely.

## Issue handoff — FP-14a/#35

Guarded local recovery verification passes against `local_augment_test`:
rollback, restore, interrupted-import resume, and idempotent import all pass
with connection-scoped cleanup. The local MySQL identity probe passes for
`local_augment` (MySQL 9.6.0), and recovery/backup/reset/restore tooling refuses
non-loopback or non-disposable targets and requires explicit confirmation.
The complete 49-table/590-column relationship/media/ownership reconciliation
requires the existing read-only migration evidence and cannot be proven by a
disposable recovery probe alone. GitHub issue #35 remains open for the final
reconciliation report.

## Issue completion — FP-16a/#36

The protected feature registry lists and persists only known flags, applies
legacy parent/child dependency semantics, defaults safely when settings are
empty, blocks new operations when a feature or required parent is disabled,
and preserves valid existing content reads/edits/deletes. Authorization, CSRF,
validation, and `feature_flags_update` audit coverage pass in the API suite.
The local implementation is complete for the issue scope. QA PASS was posted
to GitHub, issue #36 was closed as COMPLETED, and the closure state was
verified remotely after authenticated persistence, dependency, authorization,
empty-default, and audit checks.

## Issue completion — FP-16b/#41

The protected React/API site-identity surface covers applicable identity and
public-copy fields, inspected LONGBLOB asset upload/list/delete, executable
theme save, named theme defaults, reset, rollback snapshots, and audit paths.
Bounds, duplicate-key and failure behavior, CSRF/admin authorization, and
secret-safe responses are covered by the local API suite; snapshots are
created before replacement. QA PASS was posted to GitHub, issue #41 was
closed as COMPLETED, and the closure state was verified remotely.

## Issue increment — FP-09a/#31

The native exhibit editor now round-trips dimensions, placard notes,
thumbnail type/value, and comments-enabled state instead of silently sending
null/false values. Existing ordered media-item JSON, captions, poster
references, status, reorder, delete, CSRF, and admin boundaries remain in
place. Typecheck, build, safety, and diff checks passed. GitHub issue #31
The editor now also exposes collection assignment checkboxes and the legacy
archived status. Typecheck, build, safety, discovery, full API suite, and diff
checks passed. QA PASS was posted to GitHub, issue #31 was closed as
COMPLETED, and the closure state was verified remotely.

## Issue handoff — FP-12a/#34

Status: handed-off / AI-capability boundary. Local provider doubles and
secret-safe configuration exist, but accepted-result persistence, complete
provenance, rollback, cancellation, and retry workflows remain unresolved
under AH-11a/#15. GitHub issue #34 remains open. Next issue: FP-14a/#35.

## Superseded issue handoff — FP-11a/#33

Implementation increment: device tracks now register an `ended` handler so an
external browser/device shutdown releases the remaining stream, clears the
active-device state, and returns the controls to idle. Stop, replacement,
unmount, denial, and iframe-failure cleanup remain intact. Typecheck, build,
full API tests (174 passed, 7 skipped), safety, discovery, and diff gates
passed. Deterministic device doubles and visible browser evidence remain
open at that checkpoint; the later verification completed the issue. GitHub
issue #33 is closed as COMPLETED.

## Superseded issue handoff — FP-11a/#33

Status: handed-off / capability-boundary. Complete immersive camera,
microphone, fullscreen, orientation, hand/navigation, audio, and device-double
behavior remained unresolved at that checkpoint under AH-11a/#15. The later
verification completed the issue; GitHub issue #33 is closed as COMPLETED.
Next issue: FP-12a/#34.

## Superseded issue handoff — FP-10a/#32

Implementation increment: the admin editor now renders saved source in the
existing opaque-origin sandboxed runtime preview and offers guarded canvas
capture through the existing bounded PNG thumbnail endpoint. Missing canvases,
unsupported browser export, and unsaved artwork are reported truthfully; the
existing PNG upload fallback remains available. `npm test` passed (174 passed,
7 skipped); typecheck, build, safety, discovery, and diff checks passed. This
increment did not claim hardware/device capture or browser capability proof;
the later runtime verification completed the issue. GitHub issue #32 is
closed as COMPLETED.

## Superseded issue handoff — FP-10a/#32

Status: handed-off / capability-boundary. Provider-free export/runtime
primitives exist, but complete asset resolution, canvas/scene capture,
iframe permission/origin behavior, and media ownership safety require the
unresolved AH-09a/#11 and AH-11a/#15 decisions. GitHub issue #32 remains
open at that checkpoint. The later runtime verification completed the issue;
GitHub issue #32 is closed as COMPLETED.

## Issue handoff — FP-09a/#31

Status: complete. Public and admin native exhibit/collection surfaces cover
item/media mutation, delete, ordering, captions, poster/metadata fields,
collection assignment, archived visibility, CSRF, admin authorization, and
ordered public reads. GitHub issue #31 was closed as COMPLETED after QA
evidence and remote closure verification. Next issue: FP-10a/#32.

## Issue increment — FP-09a/#31 (conditional media fields)

The React exhibit media editor now exposes iframe HTML for iframe items and
HTML content plus a constrained wrapper class for content items. Existing
ordered media submission and metadata controls remain intact. Typecheck, build,
diff, and the complete API suite passed (166 passed, 7 expected skips). GitHub
issue #31 remains open for the broader ownership, mutation, and browser
evidence boundary.

## Issue handoff — FP-07a/#30

Status: complete. Feed/export aliases, bounded search, SSRF-safe refresh/import,
pending moderation, scheduled publishing, audit, idempotence, retry, and
failure paths passed QA. GitHub issue #30 was closed as COMPLETED and the
remote state was verified.

## Issue completion — FP-08a/#29

Status: complete for the local SMTP/provider boundary. Delivery remains
fail-closed when SMTP configuration is unavailable, secrets stay server-only,
transient failures retry within bounded limits, and permanent failures are
reported truthfully. Live provider credentials and production authority remain
separate external work. GitHub issue #29 was closed as COMPLETED after QA;
next issue: FP-10a/#32.

## Issue completion — FP-06b/#27

Status: complete. React comment forms cover posts, pieces, exhibits, and
exhibit collections; protected moderation/reaction operations, ownership,
CSRF, rate limits, deletion, and public filtering are verified by QA PASS.
GitHub issue #27 was closed as COMPLETED and the remote state was verified.

## Issue completion — FP-03a/#26

Status: completed after CMS workflow reconciliation. The protected React page
and section editors and their server boundaries cover create/edit/status,
navigation synchronization, ordering, soft-delete, validation, stale writes,
system protections, draft privacy, audit, and safe content round trips.
GitHub issue #26 is closed. Next issue: FP-06b/#27.

## Issue completion — FP-09b/#25

Status: completed after platform-collection CRUD and capture QA. The editor
and API cover create/edit/delete, ordering, item membership, status, safe PNG
thumbnail capture, invalid media, and destructive soft-delete behavior;
targeted API and standard repository gates passed. GitHub issue #25 is
closed. Next issue: FP-03a/#26.

## Issue completion — FP-05a/#23

Status: complete. The React request/verification UI, deterministic local mail
capture, hashed single-use token lifecycle, session behavior, failure paths,
and shared MySQL rate limiting passed QA. GitHub issue #23 was closed as
COMPLETED after remote verification. Live SMTP and unapproved OAuth remain
out of scope. Next issue: FP-02b/#25.

## Superseded issue handoff — FP-04a/#22

Historical status before the approved local ownership migration and completed
attachment matrix. This handoff was superseded by the completion entry below;
GitHub issue #22 is closed.

## Superseded issue handoff — AH-09a/#11 ownership dependency

Historical status before the user-approved additive local migration. This
handoff was superseded by the completed ownership migration and QA entry;
GitHub issue #11 is closed.

## Issue increment — FP-04a/#22 profile-photo lifecycle

The profile-photo repository now persists `user_id`, transactionally updates
the active user's image pointer when a pool connection is available, removes
prior owned replacement assets, and deletes all owned assets on removal. The
focused repository tests and full API suite pass. This increment was completed
under GitHub issue #22; the issue is now closed.

## Issue increment — FP-04a/#22 site-asset delivery

The existing site-asset administration now has same-origin binary delivery and
accessible image/audio/video/generic previews with truthful broken-media
states. This increment was completed under GitHub issue #22; its earlier
session limitation was resolved by the authenticated local browser QA recorded
in the completion entry below.

## Issue completion — FP-04a/#22

Status: completed after criterion-level QA. `docs/media-attachment-matrix.md`
maps every legacy media owner to its React/Node workflow and marks forms as
non-binary at the source boundary. Pages, posts, artwork versions, exhibits,
native and platform collections, site assets, and profile photos have tested
attach/preview/replace/detach/trash/restore/permanent-delete coverage where
applicable. Confirmed-only selection is enforced in the UI and API; byte/type
bounds, ownership, orphan handling, failed-storage behavior, broken-media
states, and accessibility metadata passed. The approved additive
`media_files.owner_user_id` migration is local-only, while the API retains a
legacy-schema fallback so the React/Node app can coexist with the PHP client
against the shared production MySQL schema until production migration is
planned. Local reconciliation found only pre-existing, explicitly preserved
`updated_at`/audit drift. GitHub issue #22 was closed after QA PASS.

## Issue completion — FP-01a/#24

Status: completed after route and canonical parity QA. The route inventory,
route matrix, approved rewrite rows, and handler inventory reconcile exactly;
permanent redirects, SPA fallback, bounded API 404 behavior, canonical links,
and published-only route boundaries passed. GitHub issue #24 is closed. Next
issue: FP-04a/#22.

# GitHub issue definitions — current corrective links and historical staging

## Corrective production findings — 2026-09-07

- [#79 — Apply stored CMS metadata on public page routes](https://github.com/cfornesa/augment-humankind-react-node/issues/79):
  criterion-ready, independent stage-2a frontend issue and the selected next
  transaction.
- [#80 — Preserve labelled select options through the form data boundary](https://github.com/cfornesa/augment-humankind-react-node/issues/80):
  stage-2b data/API issue blocked on explicit approval of the backward-compatible
  public option representation.
- [#81 — Restore usable inquiry-type choices on `/contact`](https://github.com/cfornesa/augment-humankind-react-node/issues/81):
  stage-2a route issue dependency-blocked by #80.

These are later production corrective issues, not reopenings of closed #21,
#24, or #62. The complete manifest, closure contracts, duplicate report,
blocker triage, and evidence boundaries are in `docs/task-distillation.md`.

The corrective links above reflect the 2026-09-07 production audit. Earlier
definition material below is historical staging and may describe a prior
transaction state; it does not override the current remote issue state or
reopen closed issues. The authoritative ordered manifest, evidence, current
status, and duplicate/triage decisions are in `docs/task-distillation.md`.

## Active PHP-to-React parity batch

### #65 — Public route and gallery interaction parity

[GitHub issue](https://github.com/cfornesa/augment-humankind-react-node/issues/65) · P0 · OPEN / TRACKING PARENT

Owns missing React route classification, gallery progressive loading, exhibit
carousel interaction, embed/share affordances, and immersive behavior. It must
produce the route-to-component acceptance matrix before implementation.

### #66 — Public visual system and visitor-controlled day/night theme parity

[GitHub issue](https://github.com/cfornesa/augment-humankind-react-node/issues/66) · P1 · OPEN

Owns the PHP-to-React public design-token/component translation and an
accessible local visitor light/dark/system preference. It cannot loosen the
approved custom-theme sandbox.

### #67 — Full admin-console experience and visual parity

[GitHub issue](https://github.com/cfornesa/augment-humankind-react-node/issues/67) · P1 · COMPLETE / CLOSED

Owns the responsive admin shell, screen/workflow equivalence, dedicated admin
visual system, and visible isolated-fixture QA; protected API contracts remain
the existing security boundary.

## #64 — Prevent Replit publish from re-adding incompatible constraints

[GitHub issue](https://github.com/cfornesa/augment-humankind-react-node/issues/64)

Engineering, republish, and credential-free post-publish smoke are complete.
The issue passed QA and is closed after verifying `/`,
`/health`, `/health/database`, `/api/site`, `/api/navigation`, and `/api/pages`.
The target-only version uniqueness and `ai_personas` foreign-key repairs are
covered by PostgreSQL migrations `0005` and `0006`; no rows are deleted or
rewritten. Run the smoke from a trusted shell with the authoritative published
origin, attach its redacted output, then complete QA and close the issue.

## #54 — [AH-15] Provide PostgreSQL persistence compatibility for the Replit target

[GitHub issue](https://github.com/cfornesa/augment-humankind-react-node/issues/54)

# AH-15 / GitHub #54 — PostgreSQL persistence compatibility

## PM-groomed scope

Replit with PostgreSQL is the fixed rewrite target. The existing Hostinger
MySQL database remains the read-only coexistence/migration source; Hostinger is
not a deployment target. This task owns the PostgreSQL driver/query/schema
compatibility layer and disposable verification. #52 owns the migration
procedure; #53 owns the Replit runtime/origin/media/job boundary.

## Acceptance matrix

- [ ] Inventory every MySQL-specific API/migration behavior, including driver
  APIs, placeholders, upserts, ignore semantics, locking, timestamps,
  auto-increment, enum/boolean, JSON, binary data, collations, foreign-key
  actions, pagination, and error codes.
- [ ] Document the PostgreSQL driver/query strategy and exact approved
  dependency changes. Production runtime must select one configured database
  strategy; there is no silent dual-database fallback.
- [ ] Implement equivalent transactions, locking, upserts, timestamps, JSON,
  binary/media storage, constraints, pagination, and bounded error mapping for
  every approved API domain.
- [ ] Add ordered PostgreSQL migrations and a reversible disposable migration
  path preserving IDs/relationships/order/timestamps/slugs/redirects,
  drafts/versions, provenance, and sanitized content.
- [ ] Run API, integration, concurrency, migration, rollback, and parity tests
  against disposable PostgreSQL data only; never connect tests to Hostinger.
- [ ] Produce a redacted compatibility/reconciliation report covering counts,
  relationships, content/style/theme hashes, media hashes, and representative
  route/render equivalence.

## Constraints and explicit boundaries

- The project owner has approved Replit/PostgreSQL and authorized the required
  dependency review; record each installed dependency in `docs/dependencies.md`
  before installation.
- No production schema change, shared-database write, domain change, secret
  disclosure, or `legacy/` modification.
- PostgreSQL is the runtime database. MySQL remains a separate guarded source
  for #52; do not add an implicit fallback that hides configuration errors.
- Do not alter public URLs/API contracts, authentication policy, or external
  vendors in this task.
- Replit account limits and deployment behavior are later deployment evidence,
  not implementation blockers.

## Dependencies

- #51 Replit runtime contract: complete.
- #52 source mapping and disposable migration baseline: complete.
- #53 portable runtime/origin work: parallel and must consume this database
  boundary without changing it.

## Verification plan

Engineering adds dialect inventory, PostgreSQL implementation, migrations,
disposable PostgreSQL fixtures, and redacted report. QA runs the full local
suite plus PostgreSQL-only integration/concurrency/migration/recovery/parity
checks and verifies no test uses the shared source.

## Discovery gate

Searched `_docs/tasks.md`, `.local/tasks/`, `docs/`, source SQL, existing GitHub
issues, and memory. #51/#52 are reused as dependencies, #53 remains the
parallel runtime issue, and no duplicate is needed. Former #19 is closed as
not planned and is not part of this work.

## Status

OPEN — implementation exists; remaining scope and current evidence are reconciled below.

## Distillation reconciliation — 2026-09-05 (supersedes stale status above)
Status: OPEN / implementation and workflow gaps remain; PM re-grooming is next. Priority P0, first local issue. Existing compatibility work in 73fdfe6/bdfc693 and prior smoke evidence are retained, not redone without cause.

Concrete source findings:
- apps/api/migrations/postgres/0001–0004 add rewrite metadata/rate limits/sessions/ownership but assume users and media_files already exist. They do not bootstrap the legacy application tables into an empty PostgreSQL database.
- scripts/sync-local-parity.mjs and scripts/verify-local-recovery.mjs use mysql2; database integration suites are MySQL-gated. scripts/verify-db-concurrency.mjs issues SLEEP/CONNECTION_ID SQL. A missing PostgreSQL dataset is therefore also a repository harness gap, not solely an unavailable Replit account.
- postgres-compat.ts metadataQuery selects column_key and extra from PostgreSQL information_schema.columns and fails to preserve the expected quoted Field/Type aliases. database.ts uses SHOW COLUMNS for user/profile/AI settings. Cover these paths against PostgreSQL; a translator unit smoke does not establish their behavior.
- scripts/migrate-database.mjs blocks NODE_ENV=production and requires confirmation, but does not independently establish a disposable target identity. Add fail-closed target guards before any fixture/migration/recovery execution.

Additional criterion-level completion requirements (all original six criteria remain):
- [ ] From an empty disposable local PostgreSQL target, reproducibly create the complete mapped application schema and import a sanitized representative dataset through an explicit bootstrap/import command. Preserve #52's mapping and source-only read boundary; do not reopen #52.
- [ ] Provide one documented PostgreSQL verification command covering real API writes/reads, concurrent stale writes/locks, fresh migration and replay, interrupted import/resume, rollback/restore, media/content/theme hashes, ownership, versions, ordering, slugs and redirects. It must refuse shared/production targets, scrub sensitive fixture state, clean up, and fail rather than skip required checks.
- [ ] Fix and verify metadata query compatibility and every other demonstrated dialect failure within this issue's original domain scope.
- [ ] Record all mapped source domains and approved sanitized exclusions in the reconciliation report. A few synthetic smoke rows cannot stand in for the complete mapping and representative authenticated/public route/browser evidence.

Blocker triage: base-schema and metadata paths = implementation-defect; PostgreSQL bootstrap/test/recovery and target-identity guards = workflow/infrastructure-defect; missing sanitized full dataset = verification-boundary until supplied or reproducibly constructed. All are already covered by this issue; no new database issue. Owner: database engineer / parity QA.
Exact next action: PM maps these findings to the six existing criteria, then engineer starts with empty-target bootstrap and the documented guarded PostgreSQL harness. Local disposable PostgreSQL is sufficient; Replit account access is not a prerequisite.
#55 consumes that harness in CI without owning its database implementation. #53 owns deployment observations and remains a later release gate. No test, migration, source export, or application change ran during this distillation.


---

## #55 — [INFRA-02] Automate complete local, browser, and PostgreSQL verification in CI

[GitHub issue](https://github.com/cfornesa/augment-humankind-react-node/issues/55)

## Goal
Make the existing local verification reproducible on every pull request and push, including the web suite and disposable PostgreSQL parity checks, without production credentials.

## Current behavior and evidence
At rewrite commit 39c5673 there is no .github/ workflow directory. package.json runs only the API tests at the root; scripts/verify-release.mjs also omits the existing apps/web test script. docs/production-readiness-report.md explicitly records absent CI evidence. This is a workflow/infrastructure-defect, distinct from the closed #17 local release verification and #18 issue/CI visibility audit; neither is reopened.

## Acceptance criteria
- [ ] Add a repository-owned CI workflow using locked installation and the recorded Node toolchain on pull requests and pushes; no deployment or privileged pull-request execution.
- [ ] One documented local verification entry point and CI run typecheck, API tests, the existing web tests, build, safety, discovery, and local runtime smoke checks; failures and expected skips are reported truthfully.
- [ ] Consume #54's disposable PostgreSQL bootstrap/fixture/parity command in a required database job; provision and clean up an isolated target without copied .env files, live source access, or provider secrets.
- [ ] Run representative public/authenticated editor browser checks using deterministic data/provider/device doubles, covering the current application. #56/#57/#58 add their focused product cases later; their completion is not a dependency of this issue. Keep actual hardware/provider/deployment evidence explicitly separate.
- [ ] Deliberately fail a relevant check to prove CI cannot report success; record a successful run URL for the reviewed revision and secret-safe test artifacts. If remote Actions are disabled, record the exact account boundary and next action rather than claiming PASS.
- [ ] Reconcile docs/testing-strategy.md and release/readiness instructions to the executable commands. Database tests must not silently skip when the CI database gate is requested.

## Scope and dependencies
Owner: engineer; QA: infrastructure/browser QA. Priority P1.
#54 owns database bootstrap, safety guards, import/reconciliation and persistence semantics; this issue only invokes that boundary. Start after #54 completes. Closed #17/#18 are historical coverage links, not unfinished tasks.
Out of scope: provider activation, branch-protection account changes, production deployment/cutover, new vendors, unrelated product features.

## Next action
PM confirms the complete command/job matrix, then engineer wires the existing checks and #54 harness into CI. New browser dependencies require the repository dependency review before installation.

## Local references
_docs/tasks.md; docs/task-distillation.md; docs/github-issues.md; .agents/memory/collaboration-and-verification.md.


---

## #56 — [FP-18] Complete contextual artwork generation, refinement, and version review parity

[GitHub issue](https://github.com/cfornesa/augment-humankind-react-node/issues/56)

## Goal
Complete the legacy artwork authoring loop end to end: create from a template, edit the actual selected version, generate/refine with the correct context, compare a sandboxed preview, and accept or reject without losing authored state.

## Evidence and duplicate decision
Read-only comparison: sibling cfornesa/augment-humankind at f94dca489a60c0a407edbade412888f3c23ddf1a (PiecesAdminController.php and views/admin/pieces/form.php); rewrite at 39c5673.
- apps/web/src/main.tsx AdminPieceForm/pieceDraft initializes source fields empty; generation/preview/version-edit routes reuse a generic workspace and versions expose summaries.
- apps/api/src/app.ts routes generation/regeneration/refinement through a prompt-only runAiOperation call. ai-provider.ts accepts three source strings, without legacy structured refinement/context semantics.
- database.ts createArtPieceVersion omits generation-mode/profile/persona, sonic/camera settings and draft-attempt grouping; unchanged media intent must survive version creation.
- Legacy review supports plans/patches, rendered comparison, accept/reject/retry, current-source context, selected profile/persona, visual/audio scope and recoverable draft attempts.

Classification: implementation-defect / residual parity. Closed #14/#15/#34 cover CRUD/version/AI boundary and accepted-result primitives; this issue covers their missing integrated authoring behavior. Keep them closed. Combine API semantics and UI in this one criterion-complete feature to avoid parallel backlog slices.

## Acceptance matrix
- [ ] Existing generation, preview and version-edit URLs select the correct piece/version and load its real HTML/CSS/JS, engine, supported generation mode, media intents and optional settings. Template creation uses active supported starter templates; inactive/unsupported choices produce truthful states.
- [ ] Generate/regenerate/refine requests honor authorized enabled profile/persona selection, selected engine/mode, bounded current source and confirmed owned media context. No plaintext keys, implicit provider substitution or additional egress.
- [ ] Visual-only, audio-only and combined refinement preserve excluded source/settings. Validate structured plans/patches and patch anchors; invalid, ambiguous or unmatched patches cannot replace accepted content.
- [ ] The React workflow displays plan, editable proposed source, diff and sandboxed before/after preview before acceptance. Reject/cancel leaves the accepted version unchanged; unsaved edits survive timeout, malformed output, network failure and bounded explicit repair attempts.
- [ ] Accepted changes use the existing version/media/audit boundary, retain unchanged sonic/camera/overlay/placement, generation-mode/profile/persona and provenance fields, and do not fabricate absent optional data. Media references retain ownership, intent and ordering.
- [ ] Code-producing failed/rejected attempts remain recoverable as non-current drafts with bounded sequence/attempt metadata using the existing legacy capability; errors with no usable output do not fabricate versions. Selecting/editing/forking a draft and retrying is usable; drafts never leak into public reads.
- [ ] Acceptance creates one current version atomically, rejects stale base versions and duplicate acceptance, and preserves prior history on persistence/audit/media failure. Report any partial outcome truthfully; no automatic publishing.
- [ ] Isolated PostgreSQL API tests and deterministic provider/browser tests exercise template create, selected-version edit, scoped refinement, preview, accept/reject/cancel, stale writes, double-submit, media/optional-field preservation, draft recovery, keyboard/focus/status and invalid output. Use #54's harness and wire focused checks into #55's verification entry point.

## Scope, dependencies and constraints
Priority P1. Owner: artwork engineer; QA: parity/API/browser QA.
Implementation follows #54 (persistence foundation) and #55 (verification harness). Reuse closed #14/#15/#22/#32/#33/#34/#42 capabilities; do not rebuild credential CRUD, media storage, runtime or immersive permissions.
Read sibling and legacy sources only. No production data/test writes, new vendor, live provider activation, schema/API/public URL change without the repository's explicit review. PM must map existing schema and expose any contract extension for review before implementation. Preserve bounded opaque-origin preview isolation.
Out of scope: general agent orchestration or a universal layer graph (agentic follow-up #57); unrelated text/CMS editor rewrites; deployment (#53).

## Next action
PM maps the complete legacy create/refine/version workflow to existing schema/API and every criterion, then engineer completes context/version semantics and the connected UI within this single issue. QA verifies the whole matrix before closure.

## Local references
_docs/tasks.md; docs/task-distillation.md; docs/github-issues.md; docs/behavior-crosswalk.md; .agents/memory/ai-and-provider-failures.md; .agents/memory/content-and-data-integrity.md.


---

## #57 — [AG-01] Add plan-preview-approve agentic piece creation and targeted layer editing

[GitHub issue](https://github.com/cfornesa/augment-humankind-react-node/issues/57)

## Goal
Let an author request piece creation or a targeted layer edit in natural language, inspect a bounded plan and preview, and explicitly approve the exact changes before they affect accepted content.

## User decision and efficient scope
The user confirmed on 2026-09-05: **plan → preview → approve changes**.
This is a new enhancement built on #56's complete legacy generation/refinement workflow, not a reopening of #14/#15/#34.
Initial layer scope proposed for PM: explicitly named editable regions/components in supported templates (for example background, visual object, audio or overlay) and explicit source selections. Do not infer a universal editable scene graph from arbitrary p5/Three.js/HTML code.
Architecture alternatives to review: (A) allowlisted template regions/source selections using existing versions (recommended initial scope); (B) persistent universal layer graph, deferred unless separately requested and schema-reviewed. This issue does not approve a new schema, public API or vendor.

## Acceptance criteria
- [ ] The same bounded orchestration supports new piece creation and targeted edits to a supported piece region/layer: plan, prepare proposed changes, validate, preview/diff, approve or reject. Each plan names the base version, targets and intended changes; unsupported/ambiguous targets request clarification before mutation.
- [ ] A server-owned allowlist limits operations to authorized draft creation, bounded source/setting edits and confirmed owned media references. Treat authored content/model output as data, not authority to expand tools or access; no arbitrary shell/network/database tools, credential access, publishing or destructive operations.
- [ ] A visible budget bounds steps, retries, elapsed time and request/output size. Stop/cancel, timeout, invalid output and unavailable providers stop the run truthfully while preserving the accepted version and recoverable proposed work. Reuse the approved provider adapter; no provider activation or new orchestration vendor.
- [ ] Show the proposed plan, changed targets and source diff plus an isolated render preview; the author can revise the request or reject. Targeted edits preserve unrelated regions, camera/audio settings and media references; full regeneration is an explicitly displayed separate operation.
- [ ] Approval is tied to the exact proposal and base version; enforce ownership, CSRF, feature gates, validation and stale-version checks again on the server. Changed/tampered/stale proposals require renewed preview/approval; retries/double-clicks cannot create duplicate accepted versions.
- [ ] Successful approval creates one atomic recoverable version with bounded run/actor/model/target/sequence provenance and a visible undo/restore action through existing version history. Rejection or cancellation cannot change the current/published version. Any retained attempts remain private drafts.
- [ ] Demonstrate an actual bounded multi-step plan/prepare/validate workflow with deterministic provider/tool doubles, not a relabeled single prompt. Browser/API/PostgreSQL tests cover create, layer edit, out-of-target proposals, malicious content, stale approval, double-submit, cancellation, timeout, invalid output, missing capabilities, undo, keyboard/focus/status and no egress/secrets.
- [ ] Reuse one orchestration boundary for these piece actions and comparable metadata/settings edits within the same piece. Document an adapter contract for later editors; do not expand this issue into a separate agent implementation for every CMS domain.

## Dependencies, coverage and status
PROPOSED / dependency-blocked by #56; #54/#55 are transitive prerequisites. Priority P1. Owner: artwork/AI engineer; QA: security/parity/browser QA.
#56 owns selected-version loading, scoped generation semantics and review/persistence primitives; this issue owns multi-step orchestration, target selection and proposal-bound approval.
No universal graph, cross-site autonomous publishing, background scheduled agents, new provider/vendor, deployment (#53), or unrelated editor rebuild is included.
Provider credentials and live-model behavior remain an external verification boundary; deterministic local completion must not claim live-provider evidence.

## Next action
PM confirms the initial target vocabulary and operation/budget/approval matrix against #56, presents any necessary API/schema alternatives for explicit review, then engineers the complete creation-and-targeted-edit workflow. Future CMS actions use the adapter only when separately scoped.

## Local references
_docs/tasks.md; docs/task-distillation.md; docs/github-issues.md; .agents/memory/ai-and-provider-failures.md; .agents/memory/content-and-data-integrity.md; .agents/memory/authentication-and-api-boundaries.md.


---

## #58 — [FP-19] Restore combined blog filters and persistent site-search controls

[GitHub issue](https://github.com/cfornesa/augment-humankind-react-node/issues/58)

## Goal
Preserve the legacy public discovery workflow: combine blog query/category/sort and retain site-search content-type/sort selections across navigation and resubmission.

## Current behavior and evidence
Sibling augment-humankind at f94dca4: public/app/controllers/BlogController.php reads q/cat/sort; public/app/views/blog/search.php exposes type/sort controls and preserves them in the form.
Rewrite at 39c5673: apps/web/src/main.tsx load() builds default /api/posts?limit=25 or a category-only URL; database.ts posts() fixes newest-first ordering. Site search passes URL type/sort to the API but its form only submits q.
Classification: implementation-defect. Closed #6/#7/#12/#13/#21/#24/#28/#30 cover shell/routes/blog/search foundations. This is a concrete residual combined-filter interaction, not a reason to reopen those issues. #53/#54 do not own it.

## Acceptance criteria
- [ ] Blog q/category/sort combinations match supported legacy semantics with bounded query inputs and deterministic results; preserve existing public routes and default behavior.
- [ ] Expose accessible blog controls and site-search type/sort controls, preserving selected values on submit, reload, back/forward and filter navigation.
- [ ] Reuse existing search/category/read boundaries and preserve published-only, non-deleted visibility, feature gates and pagination bounds; drafts cannot appear.
- [ ] Invalid/unknown filters, empty results, failed requests and long queries have explicit bounded behavior and no unsafe SQL interpolation.
- [ ] Deterministic API/PostgreSQL and browser tests cover combined filters, ordering/ties, query retention, empty/invalid states, published privacy and keyboard/focus/status behavior. Add tests to #55's established runner.
- [ ] Update route/behavior evidence with the supported parameter matrix. Review any necessary public API extension before implementation.

## Dependencies / ownership / next action
PROPOSED / dependency-blocked by #54/#55. Priority P2. Owner: web/API engineer; QA: public parity/browser QA.
PM compares the complete legacy parameter matrix to the existing API, then engineer implements the smallest compatible adapter and controls.
Out of scope: search vendor, new search engine/index, unrelated publishing/CMS changes, provider activation, deployment (#53).
No application or legacy code changed during discovery.

## Local references
_docs/tasks.md; docs/task-distillation.md; docs/github-issues.md; docs/behavior-crosswalk.md; .agents/memory/legacy-product-contracts.md.


---

## #53 — [AH-16] Implement a portable Replit runtime and split frontend/API boundary

[GitHub issue](https://github.com/cfornesa/augment-humankind-react-node/issues/53)

## Goal
Finish verification of the existing portable Replit runtime and secure same-origin/split-origin boundary, preserving its implemented behavior and attaching the remaining deployment evidence.

## Current status and retained evidence
OPEN / verification-boundary for published deployment; local runtime implementation and QA are recorded in 890a2f4 and the prior QA/handoff comments. The 2026-09-01 report records passing replit:verify, API/typecheck/build, exact-origin CORS and shell checks. These are historical results, not tests rerun by the 2026-09-05 distillation.
#51 and #52 are closed prerequisites. #54 owns complete PostgreSQL bootstrap, persistence and dataset evidence; #55 owns CI. No duplicate deployment issue is needed.
This body incorporates the already-recorded scope correction: Hostinger hosts the PHP source only and has no rewrite deployment acceptance criterion. Platform selection is not reopened.

## Complete acceptance matrix
- [ ] The API binds to the deployment-provided PORT/public interface, stays running and passes the deployment health timeout. Retain local evidence and verify published behavior.
- [ ] Explicit frontend API-origin configuration covers API, media, downloads, OAuth and canonical paths for same-origin and split-origin operation.
- [ ] Exact-origin CORS/preflight, credentials, cookies, CSRF, allowlists and OAuth callbacks pass the security/browser matrix without wildcard weakening.
- [ ] Required secret names and production-versus-preview isolation are documented and verified in Replit; values never enter source, logs, bundles or evidence.
- [ ] Database-backed media/artifacts survive restart/redeploy; required data does not rely on the published filesystem. Use #54's persistence evidence rather than adding a storage vendor.
- [ ] Publishing/feed jobs have authenticated, bounded, idempotent and observable execution; verify the deployed scheduler and duplicate/failure behavior.
- [ ] Record redacted build/start settings, published health, logs, restart/redeploy and rollback evidence. Separate application rollback from data restore and preserve the #52/#54 recovery boundary.

## Order, boundaries and blocker triage
Owner: deployment operator + engineer; QA: deployment/security/browser QA. Priority: release gate, after local parity/agentic work (#54, #55, #56, #57, #58).
Class: verification-boundary, with #54 dependency for data-backed release acceptance. No newly demonstrated runtime defect in this pass, so no child issue. Published-account evidence is not a prerequisite to local feature engineering.
Any runtime fixes discovered against this matrix remain in this issue. New unrelated defects go through discovery/deduplication.
No production deployment, domain cutover, live-provider activation or data write is authorized by distillation. Such actions require the repository's separate deployment authorization.
Out of scope: PostgreSQL implementation (#54), CI (#55), artwork parity (#56), agentic authoring (#57), discovery filters (#58), platform choice, Hostinger delivery and new vendors.

## Exact next action
PM maps each retained local result and pending account observation to the seven criteria. During an authorized Replit deployment window, the operator verifies published /health, origin/session behavior, secret isolation, durable media, scheduler, logs/restart/redeploy and rollback. Until then keep this issue open and explicitly release-bound; do not select it ahead of ready local issues in a sequential backlog run.

## Local references
_docs/tasks.md; docs/task-distillation.md; docs/github-issues.md; .local/tasks/ah-16-replit-runtime-boundary.md; docs/replit-deployment-contract.md; docs/production-readiness-report.md; .agents/memory/hosting-target-and-data-portability.md.


---

## Historical issue definitions (status superseded by current manifest)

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

### AH-13 — Confirm Replit production architecture and deployment prerequisites

Tracked in [GitHub #51](https://github.com/cfornesa/augment-humankind-react-node/issues/51).
Depends on AH-12a and AH-12b. Replit with PostgreSQL is the user-approved
primary production and staging architecture. Define the concrete runtime,
frontend/API topology, secrets, portability, security, persistence, media,
domains, logs, restarts, health checks, scheduled jobs, and database lifecycle
for the existing React/Node application. Account-specific limits and runtime
observations are later deployment evidence, not prerequisites for local
implementation. Do not reopen the platform choice. No deployment, vendor
adoption, schema change, or production data write is included.

### AH-14 — Plan and verify reversible migration of existing MySQL content to Replit

Tracked in [GitHub #52](https://github.com/cfornesa/augment-humankind-react-node/issues/52).
Depends on the #51 contract-grooming pass and the completed AH-12 local
migration machinery. Inventory
and preserve exact pages, sections, navigation, copy, styles/themes, media,
slugs, redirects, versions, and approved content. Define in-place versus
separate-database operation, rehearse sanitized export/import against
disposable data, compare content/media/style hashes and renderings, prove
rollback/idempotence, and prepare a cutover checklist. No production
migration or domain cutover is included.

### AH-15 — Provide PostgreSQL persistence compatibility for the Replit target

Tracked in [GitHub #54](https://github.com/cfornesa/augment-humankind-react-node/issues/54).
Depends on the #51 contract-grooming pass and the #52 migration mapping; AH-16
is a parallel runtime track. Inventory and replace MySQL-specific
driver, query, schema, locking, upsert, timestamp, JSON, binary, collation, and
constraint assumptions for the approved Replit PostgreSQL persistence target.
Preserve exact
content/style/theme/media semantics and prove disposable migration,
concurrency, rollback, and parity evidence. No production database write or
unapproved dependency is included.

### AH-16 — Implement a portable Replit runtime and split frontend/API boundary

Tracked in [GitHub #53](https://github.com/cfornesa/augment-humankind-react-node/issues/53).
Depends on the #51 contract-grooming pass. Make the Node API explicitly compatible with Replit's
port/interface and long-running health requirements, and make the React build
portable between same-origin and split-origin delivery. Verify production
secrets, CORS, cookies, CSRF, OAuth callbacks, media durability, scheduled
jobs, logs, restart/redeploy, and rollback. Hostinger is not an active delivery
target or acceptance gate; it remains only the current PHP application's
read-only migration source. No production cutover or vendor activation is
included.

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

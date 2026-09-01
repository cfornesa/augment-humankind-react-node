# Task distillation — 2026-08-30

Reconciled local backlog manifest for the Augment Humankind React/Node
rewrite. This is the criterion-ready local source for repository GitHub issue
reconciliation; it is not itself a GitHub issue. Issue creation is supported
from this repository when access is valid. The connector created the original
roadmap issues and the later full-parity children. This pass additionally
created issue #47 for the shared-MySQL concurrency/runtime configuration gap.
The 2026-08-31 parity audit also created #49 for cross-domain CMS trash
workflows and #50 for applying persisted public copy/theme data in the visitor
runtime.

## Evidence and tooling boundary

Sources: `_docs/tasks.md`, `BACKLOG.md`, `docs/github-issues.md`,
`docs/local-mvp-scope.md`, `docs/acceptance-matrix.md`,
`docs/security-model.md`, `docs/testing-strategy.md`, and the discovery files
`docs/legacy-inventory.md`, `docs/route-matrix.md`,
`docs/behavior-crosswalk.md`, `docs/database-migration.md`, and
`docs/pre-implementation-runbook.md`. Durable constraints are linked from the
indexed topics in `.agents/memory/`.

Worktree evidence: `main` tracks `origin/main`; the current worktree contains
the user's uncommitted documentation and task-reconciliation changes. Those
changes were preserved and not committed by this pass.

GitHub enumeration was verified with `gh auth status`, `gh repo view`, and
`gh issue list --state all --limit 100 --json number,title,url,state,labels,body`.
The active `cfornesa` account is authenticated through the keychain, the exact
private repository is `cfornesa/augment-humankind-react-node`, Issues are
enabled, and 25 project issues are present, including AH-13/#51, AH-14/#52,
AH-16/#53, and AH-15/#54. AH-06c/#5 and AH-12b/#18 are closed; #51, #52,
#53, and #54 are the open rewrite issues. Former Hostinger issue #19 is closed
as not planned and retained only in durable memory. No credential
values belong in chat, source, or this manifest.

### Interpretation of pending parity rows

Pending or unreviewed route and behavior rows are not capability exclusions.
The legacy PHP router/controllers, checked-in schema and migrations, and
approved live-database read evidence provide the blueprint for adapting every
preserved operation into React/Node. A row remains open until its adapted
implementation and acceptance evidence are complete; only an explicit product
decision may defer or retire it.

## Complete issue manifest

## Backlog-session reconciliation — 2026-09-01

The current authenticated audit found four open issues: #51, #52, #53, and
#54. The former Hostinger issue #19 is closed as not planned and is retained
only in durable memory. #51 is ready for PM
grooming under the user-approved Replit/PostgreSQL decision; #52, #53, and #54
are ready for sequential implementation after the #51 contract-grooming pass.
No duplicate or new actionable follow-up was discovered, and no application
implementation or dependency change was started. The full
terminal-status manifest and exact next actions are recorded in
`.local/tasks/backlog-session-manifest.md`.

All non-completed entries now have actual GitHub issues. Completed items are
not duplicated; AH-02 now has the user-supplied account evidence recorded,
while the former AH-12c/#19 Hostinger alternative is closed as not planned and
is not part of the rewrite backlog. The 2026-09-01 distillation added
AH-13/#51 for the selected Replit architecture and deployment prerequisites and AH-14/#52 for a
reversible exact-content migration plan; AH-15/#54 and AH-16/#53 now capture
the PostgreSQL and portable-runtime implementation gaps. All four are open and
no implementation was started.

| ID | GitHub issue |
|---|---|
| AH-02 | [#1](https://github.com/cfornesa/augment-humankind-react-node/issues/1) |
| AH-03 | [#2](https://github.com/cfornesa/augment-humankind-react-node/issues/2) |
| AH-04 | [#3](https://github.com/cfornesa/augment-humankind-react-node/issues/3) |
| AH-05 | [#4](https://github.com/cfornesa/augment-humankind-react-node/issues/4) |
| AH-06c | [#5](https://github.com/cfornesa/augment-humankind-react-node/issues/5) |
| AH-07 | [#6](https://github.com/cfornesa/augment-humankind-react-node/issues/6) |
| AH-07a | [#7](https://github.com/cfornesa/augment-humankind-react-node/issues/7) |
| AH-07b | [#8](https://github.com/cfornesa/augment-humankind-react-node/issues/8) |
| AH-08 | [#9](https://github.com/cfornesa/augment-humankind-react-node/issues/9) |
| AH-09 | [#10](https://github.com/cfornesa/augment-humankind-react-node/issues/10) |
| AH-09a | [#11](https://github.com/cfornesa/augment-humankind-react-node/issues/11) |
| AH-10 | [#12](https://github.com/cfornesa/augment-humankind-react-node/issues/12) |
| AH-10a | [#13](https://github.com/cfornesa/augment-humankind-react-node/issues/13) |
| AH-11 | [#14](https://github.com/cfornesa/augment-humankind-react-node/issues/14) |
| AH-11a | [#15](https://github.com/cfornesa/augment-humankind-react-node/issues/15) |
| AH-12 | [#16](https://github.com/cfornesa/augment-humankind-react-node/issues/16) |
| AH-12a | [#17](https://github.com/cfornesa/augment-humankind-react-node/issues/17) |
| AH-12b | [#18](https://github.com/cfornesa/augment-humankind-react-node/issues/18) (closed) |
| AH-13 | [#51](https://github.com/cfornesa/augment-humankind-react-node/issues/51) |
| AH-14 | [#52](https://github.com/cfornesa/augment-humankind-react-node/issues/52) |
| AH-15 | [#54](https://github.com/cfornesa/augment-humankind-react-node/issues/54) |
| AH-16 | [#53](https://github.com/cfornesa/augment-humankind-react-node/issues/53) |
| INFRA-01 | [#47](https://github.com/cfornesa/augment-humankind-react-node/issues/47) |

| Order | ID | Goal | Dependencies | Status | Owner / QA | Linked durable topics |
|---:|---|---|---|---|---|---|
| 1 | AH-01 | Reconcile the rewrite plan and PM → engineer → QA workflow. | — | COMPLETE | PM / repository review | `AGENTS.md`, `_docs/process.md` |
| 2 | AH-03 | Reconcile the live database read-only and isolate write-test verification. | Isolated test target | IN PROGRESS | Engineer / migration-security QA | migration, security, integrity |
| 3 | AH-04 | Complete route, API, role, content, media, job, algorithm, and test inventory against the live schema. | — | COMPLETE | PM + engineer / parity QA | legacy contracts |
| 4 | AH-05 | Classify every capability preserve, redesign, defer, or retire. | AH-04 | COMPLETE | PM / product review | legacy contracts, auth, media, AI |
| 5 | AH-06 | Approve architecture and dependency direction. | AH-04, AH-05 | COMPLETE | Human + PM / architecture QA | `DECISIONS.md`, dependencies |
| 6 | AH-06a | Provide database-independent React/Vite + Express workspace and root dev command. | AH-06 | COMPLETE | Engineer + QA | collaboration |
| 7 | AH-06b | Keep install, build, typecheck, test, dev, and shutdown reproducible. | AH-06a | COMPLETE | Engineer / repository QA | collaboration |
| 8 | AH-06c | Establish safe config, redacted diagnostics, errors, payload bounds, and readiness boundaries. | AH-06b | COMPLETE | Engineer / security QA | security, migration |
| 9 | AH-07 | Implement accessible public shell, settings, navigation, loading/error states, and responsive behavior. | AH-06c, AH-04, AH-05 | COMPLETE | Engineer / browser-accessibility QA | accessibility, legacy contracts |
| 9a | AH-07-mobile | Verify and harden the public shell at narrow mobile widths. | AH-07 | COMPLETE | Engineer / browser-accessibility QA | accessibility, responsive behavior |
| 10 | AH-07a | Implement approved public routes, canonical links, not-found behavior, and permanent redirects. | AH-07, route review | COMPLETE | Engineer / route QA | legacy contracts |
| 11 | AH-07b | Define approved read API, schemas, errors, bounds, and typed client. | AH-06c, AH-07a | COMPLETE | Engineer / API QA | auth boundaries, integrity |
| 12 | AH-08 | Add sessions, local identities, profiles, roles, admin authorization, CSRF, and rate limits. | AH-03, AH-07b, auth approval | COMPLETE | Engineer / security-API QA | auth, security |
| 13 | AH-09 | Implement CMS pages, drafts, publishing, system protections, ordering, concurrency, and audit records. | AH-03, AH-08, AH-07a | COMPLETE | Engineer / migration-browser QA | integrity |
| 14 | AH-09a | Implement bounded, inspected, owned media upload, delivery, replacement, deletion, and migration handling. | AH-03, AH-08, media decision | PROPOSED | Engineer / upload-security QA | media, integrity |
| 15 | AH-10 | Implement posts, categories, comments, moderation, publication times, and public rendering. | AH-09 | COMPLETE | Engineer / API-browser QA | integrity |
| 16 | AH-10a | Implement feeds, bounded search, scheduled publishing, and idempotent jobs. | AH-10, job decision | COMPLETE | Engineer / contract-failure QA | integrity, AI failures |
| 17 | AH-11 | Implement artwork, versions, provenance, collections, ownership, and bounded exports. | AH-09a, schema/media decisions | COMPLETE | Engineer / migration-API-browser QA | deterministic rendering, integrity |
| 18 | AH-11a | Add deterministic AI boundaries, camera/audio permissions, immersive fallbacks, and reduced motion. | AH-11, provider/browser decisions | PROPOSED | Engineer / provider-accessibility-browser QA | AI, media, accessibility |
| 19 | AH-12 | Build repeatable legacy migration and reconciliation with provenance/media integrity. | AH-03, AH-09, AH-09a, AH-10, AH-11 | PROPOSED | Engineer / migration QA | migration, integrity |
| 20 | AH-12a | Complete security, API, migration, browser, accessibility, backup/restore, and release verification. | Prior implementation items | PROPOSED | QA / engineer fixes findings | security, accessibility, collaboration |
| 21 | AH-02 | Verify account-specific Hostinger runtime, database, operations, and cron. | Deployment consideration | COMPLETE | PM + engineer / deployment QA | deployment-time questions remain explicitly recorded |
| 22 | AH-12b | Reconcile and maintain the GitHub issue set. | AH-12a, repository-access verification | COMPLETE | PM / CI QA | collaboration |
| 24 | AH-13 | Confirm Replit production architecture and deployment prerequisites. | User-approved Replit/PostgreSQL direction | READY | PM + engineer / deployment-data QA | Account-specific deployment observations are a later release gate | Groom and document the local Replit runtime contract |
| 25 | AH-14 | Plan and verify reversible migration of existing MySQL content to the selected Replit runtime. | AH-13 contract grooming, AH-12/#16 local migration machinery | READY | engineer / migration-data QA | Implementation dependency only; no production writes | Build mapping matrix after #51 grooming |
| 26 | AH-16 | Implement a portable Replit runtime and split frontend/API boundary. | AH-13 contract grooming | IN PROGRESS | engineer / deployment-security-browser QA | Deployment-account evidence is a later production-readiness gate | Runtime, origin, secret, media, and job verification |
| 27 | AH-15 | Provide PostgreSQL persistence compatibility for the Replit target. | AH-13 contract grooming, AH-14 mapping | VERIFICATION-BOUND | engineer / PostgreSQL-migration QA | Full disposable application-dataset PostgreSQL route/concurrency/parity gate | Run isolated Replit PostgreSQL dataset checks |

## Criterion-ready definitions

The complete implementation definitions for AH-06b, AH-06c, and AH-07 through
AH-12 are in `docs/github-issues.md`. The discovery definitions below close
the only missing criterion-ready coverage.

Before changing discovery evidence, run `npm run discovery:verify`. It checks
that the route catalog, route matrix, handler catalog, reconciled source
column inventory, and behavior crosswalk remain internally complete at 323
route declarations, 49 tables, 590 live columns, and 13 classified domains.
It does not connect to or modify any database and does not replace required
human review of the crosswalk.

### INFRA-01 — Shared MySQL concurrency and coexistence runtime

Status: PROPOSED; linked to [#47](https://github.com/cfornesa/augment-humankind-react-node/issues/47).
The PHP and React/Node applications are two clients of the same MySQL backend
during the replacement period. The current API pool is hard-coded to five
connections and the normal root launcher strips `DB_*`/`REWRITE_DATABASE_URL`,
which prevents the intended shared-database runtime. This is an
implementation/infrastructure defect, not a permission blocker.

Goal: allow explicit shared-database runtime configuration and safe concurrent
Node workers/processes without pool exhaustion making the API unavailable.
Acceptance: configurable bounded pool, queued wait behavior, keepalive and
timeouts, aggregate worker-budget documentation, local concurrency/config
tests, and no credential leakage. Host-specific connection limits remain a
verification boundary until account evidence exists.

### AH-01 — Reconcile the project plan

Goal: make the React/Node rewrite map the only actionable plan. Acceptance:
`_docs/process.md` points to `_docs/tasks.md`; inherited Django/animation work
is not actionable; `legacy/` is read-only; `BACKLOG.md` and `_docs/tasks.md`
agree. Out of scope: implementation, database access, deployment, and
publication. Next action: none; retain completion evidence.

### AH-03 — Isolate development databases

Status: COMPLETE for database isolation and controlled local import. The local
rewrite target uses `LOCAL_DB_*`, the live source is read-only, and
`npm run db:test:reset` rebuilds the deterministic `<LOCAL_DB_NAME>_test`
target from the sanitized local copy. The corrected exporter was imported twice
into the local target; all 41 non-secret tables, key row counts, media-byte
aggregates, and foreign-key orphan checks were verified.

Goal: enable database-backed work without touching the copied PHP target.
Acceptance is satisfied for local development: the approved rewrite target and
deterministic disposable test target exist, ignored environment files remain
distinct, and a sanitized read-only export/import was verified without secrets.
Full row-level migration reconciliation remains under AH-12. Out of scope:
production migration, schema redesign, and deployment.

### AH-04 — Inventory the legacy application

Goal: make parity implementable from reviewed evidence. Acceptance:
`docs/legacy-inventory.md` is source-reviewed; `docs/route-matrix.md` covers
all catalog declarations with method, path, status/content type, redirect,
auth/role, feature gate, disposition, and evidence; the schema map reconciles
with the ordered setup manifest; roles, content, media, admin, flags, jobs,
algorithms, APIs, and tests each have evidence or an explicit gap. Out of
scope: route rewrites and mutating/live legacy requests. Next action: fill the
route matrix and schema map in a safe environment.

### AH-05 — Build the behavior crosswalk

Goal: obtain an explicit product disposition for every core capability.
Acceptance: each inventory capability is preserve, redesign internally, defer,
or retire; each classification has evidence and required URL/API/schema/OAuth/
vendor approval notes; no core capability is unclassified; uncertain camera,
audio, immersive, export, and provider behavior remains an evidence gap.
Out of scope: implementing deferred capabilities or selecting unapproved
contracts. Next action: human-review the crosswalk and record decisions.

## Duplicate and covered-work report

- AH-06b is already covered by the completed task and its staged definition;
  no duplicate.
- AH-06c appears in `BACKLOG.md`, `_docs/tasks.md`, and
  `docs/github-issues.md`; it remains one active task.
- AH-07–AH-12 are umbrella labels in `_docs/tasks.md`; their single staged
  decompositions in `docs/github-issues.md` are covered records, not extras.
- AH-02 is intentionally deferred in all local sources; it is not missing.
- Remote duplicate comparison is complete against the authenticated Issues
  tab; no unlisted duplicate was found in the current issue set; #47 is the
  newly created, non-duplicate concurrency task.

## Dependency/order rationale

Finish safety and discovery first: AH-03 protects data, AH-04 supplies
compatibility facts, and AH-05 converts them into approved scope. AH-06c then
closes the local runtime/security boundary. The shell and typed API precede
identity and writes; CMS/media precede publishing/artwork; migration waits for
all domains; release verification waits for implementation. AH-02, AH-12b,
and Replit deployment verification is a later publication gate.

## Blocker triage and follow-up decisions

| Item | Class | Follow-up decision | Owner / exact next action |
|---|---|---|---|
| GitHub linkage | resolved | Authenticated GitHub access verified the exact private repository, Issues enabled, and the issue set linked above. | Future sessions: use the authenticated GitHub integration; `gh auth login` is the recovery path. |
| AH-03 write-test target | resolved | The deterministic local target and derived disposable test target are populated from a repeatable sanitized import; the exporter JSON-serializes object-valued columns without changing production. | QA: retain the local-only targets and rerun the guarded import/reset procedure when source data changes. |
| AH-04 schema captures | resolved | AH-04/#3 passed QA after live metadata was recorded (49 tables/590 columns), the prior 533-column source gap was reconciled, `art_piece_categories` provenance was tied to the legacy portfolio-taxonomy migration/setup step, and route/API evidence was verified. | AH-12: use the reconciled inventory when implementing migration and relationship checks. |
| AH-05 review | dependency-blocked | Covered by AH-05; no child issue. | Human/PM: review classifications before activating AH-07. |
| AH-02 hPanel evidence | verification-boundary | Covered by deferred AH-02; no child issue. | PM/engineer: capture plan/runtime/limits/log/restart/DB/cron evidence when deployment is considered. |
| Shared MySQL coexistence and pool sizing | implementation/infrastructure-defect | New criterion-ready issue [#47](https://github.com/cfornesa/augment-humankind-react-node/issues/47); not covered by the existing domain or deployment issues. | Engineer: configure the shared runtime and pool; QA: run concurrent local requests and verify bounded failure behavior. |
| Older document status wording | non-actionable | No issue; `DECISIONS.md` and `docs/dependencies.md` govern selected local stack. | PM: normalize wording during the next relevant grooming pass. |

## Reconciliation result

Every discovered item is complete, covered by one local task, deferred, or
blocked with an owner and next action. No new memory topic is needed: durable
constraints are already indexed under `.agents/memory/`. The authenticated
GitHub integration returned the existing issue set and the new #47 issue. The
shared local MySQL prerequisite is resolved, and the concurrency slice now has
local configuration and concurrent-query evidence. Remaining gates include
behavior crosswalk review and account-specific Hostinger capacity evidence;
Hostinger remains deferred and is not required for local implementation.

## Current full-parity decomposition proposal

The umbrella roadmap has now been investigated against the legacy PHP
controllers, route catalog, schema/migration source, and current React/Node
implementation. The criterion-sized children are recorded in
`docs/full-parity-task-proposal.md` and reconciled into GitHub issues #21–#46.
They are implementation tasks, but their creation does not authorize
implementation or issue closure.

## Approved child-issue reconciliation

On 2026-08-30 the human approved the full-parity decomposition. The
task-distillation pass created and parent-linked child issues #21 through #46
for the independently implementable gaps recorded in
`docs/full-parity-task-proposal.md`. Existing AH issues remain open parent
records; no parent was closed or reopened, and no implementation was
triggered. The created-issue manifest is maintained in the proposal document.

## 2026-08-31 CMS parity audit follow-ups

The sibling `/Users/Fornesus/Code/augment-humankind` PHP repository was
compared read-only with the rewrite's API/UI, route matrix, legacy controller
catalog, and existing closed-issue criteria. Previously created parity issues
#21–#47 were rechecked as covered/closed. Two distinct omissions were found:

| ID | GitHub issue | Current behavior | Desired behavior | Class | Order |
|---|---|---|---|---|---:|
| FP-17a | [#49](https://github.com/cfornesa/augment-humankind-react-node/issues/49) | API trash primitives exist, but the React recycle bin explicitly disables bulk emptying and only exposes permanent deletion for pages. | Match legacy restore, purge, and per-domain empty-trash behavior for all supported content/media types. | implementation-defect | 1 |
| FP-17b | [#50](https://github.com/cfornesa/augment-humankind-react-node/issues/50) | Admin theme/public-copy data is stored and editable, but visitor React output uses hardcoded copy/fixed CSS and does not apply active theme code. | Apply approved persisted copy, tokens, and safely bounded active theme runtime behavior to public pages. | implementation-defect | 2 (technically independent) |

The durable hosting/data-portability constraint is recorded in
`hosting-target-and-data-portability.md`, linked from `MEMORY.md` and issues
#51, #52, #53, and #54. Hostinger current-PHP context is recorded only in that
memory topic. Existing `legacy-product-contracts.md`,
`content-and-data-integrity.md`, `deterministic-rendering.md`,
`media-and-runtime-lifecycle.md`, `accessibility-and-browser-evidence.md`, and
`security-and-secrets.md` cover the remaining constraints. The two new issues
are criterion-ready and authorized; neither was implemented in this pass.

## Current ordered issue manifest for backlog-session

| Issue | URL | Backlog entry | Dependencies | Scope | Status | Blocker/follow-up | Owner/next action |
|---|---|---|---|---|---|---|---|
| #49 FP-17a | [GitHub](https://github.com/cfornesa/augment-humankind-react-node/issues/49) | `_docs/tasks.md`, `docs/github-issues.md` | AH-09/#10, AH-09a/#11, AH-10/#12, AH-11/#14 | Cross-domain CMS trash UI/API and isolated verification | closed / QA PASS | Focused API test, typecheck, and build passed; full suite sandbox bind failure classified separately | Reconciled: GitHub issue closed after QA comment |
| #50 FP-17b | [GitHub](https://github.com/cfornesa/augment-humankind-react-node/issues/50) | `_docs/tasks.md`, `docs/github-issues.md` | AH-07/#6, #21, #41 | Persisted public copy/theme runtime application | completed / QA PASS | Approved opaque-origin sandbox/CSP boundary implemented and verified | Reconciled: GitHub issue closed after QA PASS |
| #51 AH-13 | [GitHub](https://github.com/cfornesa/augment-humankind-react-node/issues/51) | `_docs/tasks.md`, `docs/github-issues.md`, `.local/tasks/ah-13-replit-runtime-contract.md` | User-approved Replit/PostgreSQL direction | Replit runtime and local deployment contract | closed / QA PASS | Account-specific observations are later deployment evidence, not implementation prerequisites | Reconciled: GitHub closed after QA PASS |
| #52 AH-14 | [GitHub](https://github.com/cfornesa/augment-humankind-react-node/issues/52) | `_docs/tasks.md`, `docs/github-issues.md` | #51 contract complete, AH-12/#16 local migration machinery | Reversible exact-content migration to Replit PostgreSQL | closed / QA PASS | Final PostgreSQL execution is linked to #54; no platform-selection blocker | Reconciled: GitHub closed after QA PASS |
| #54 AH-15 | [GitHub](https://github.com/cfornesa/augment-humankind-react-node/issues/54) | `_docs/tasks.md`, `docs/github-issues.md` | #51 contract complete, #52 mapping | PostgreSQL driver/schema/query compatibility | VERIFICATION-BOUND | Full disposable application-dataset PostgreSQL route/concurrency/parity gate | QA: run isolated Replit PostgreSQL dataset checks |
| #53 AH-16 | [GitHub](https://github.com/cfornesa/augment-humankind-react-node/issues/53) | `_docs/tasks.md`, `docs/github-issues.md` | #51 contract grooming | Replit runtime and portable split frontend/API boundary | IN PROGRESS | Deployment-account evidence is a later production-readiness gate | QA: verify runtime/origin/security/media/job matrix |

Order was #49 → #50 → #51 → #52 → (#53 and #54 in parallel). Former #19 was
closed as not planned and moved to durable memory: parity implementation precedes the
Replit deployment contract, the confirmed contract precedes exact-content data
migration, and the runtime and PostgreSQL tracks can then proceed in parallel.
The historical issues (#1–#18 and #20–#47) remain reconciled closed
records, and #49/#50 are closed after QA. The merge PR #48 is not an issue.
Final distillation counts for this pass: 2 open issues, 0 duplicates, 0
pending-authorization items, and 0 unclassified gaps. The corrected order is
#51 and #52 reconciled closed, then #54, followed by #53 as their implementation dependencies permit;
#19 is not part of the rewrite backlog. Account-specific Replit
deployment evidence remains a later release gate.

# Augment Humankind Rewrite Task Map

Status: local MVP scaffolding and implementation. This replaces the inherited
Django/animation task plan. The PM -> engineer -> QA workflow remains active,
but every task below is specific to the React/Node rewrite.

## Operating gates

- Product-slice implementation must follow the legacy inventory and behavior
  crosswalk; database-independent workspace scaffolding is allowed first.
- No dependency may be installed until `docs/architecture-gate.md` is
  approved and `docs/dependencies.md` is updated.
- No local process may write to the database named by the copied `.env`.
- Public URL changes, schema changes, OAuth configuration, public API
  contracts, and external vendors require explicit approval.
- GitHub issue linkage is deferred because this repository is not published.

## Discovery tasks

### AH-01 — Reconcile the project plan

Owner: PM. Replace inherited product tasks with this map and keep the existing
agent workflow. Acceptance: the workflow references this file, no inherited
Django/animation task is actionable, and the legacy application remains a
read-only reference.

### AH-02 — Verify Hostinger feasibility

Owner: PM. Confirm the actual Cloud Startup hPanel capabilities, Node runtime,
MySQL limits, backups, environment variables, logs, restarts, and scheduled
jobs. Acceptance: `docs/hosting-and-database.md` contains account-specific
evidence or clearly marked open questions.

Next action: follow `docs/pre-implementation-runbook.md` and capture the plan
name and hPanel values or screenshots, including the Node Web App workflow,
React/static-build compatibility, environment
variables, runtime logs, redeploy/restart, MySQL import, and cron behavior;
public documentation is only preliminary evidence.

### AH-03 — Isolate development databases

Owner: engineer. Create separate rewrite-development and disposable-test
database targets only after their names and credentials are explicitly
approved. Acceptance: controlled read-only export/import procedure,
non-production safeguards, and repeatable verification are documented.

Next action: approve database names and obtain separate credentials through
hPanel; do not reuse the copied `.env`.

### AH-04 — Inventory the legacy application

Owner: PM + engineer. Catalog routes, redirects, APIs, roles, content,
media, artwork, collections, admin functions, flags, jobs, algorithms, and
tests. Acceptance: `docs/legacy-inventory.md` is reviewed against the source.

Next action: enrich `docs/route-matrix.md` using the exact declarations in
`docs/legacy-route-catalog.md` and handlers in
`docs/legacy-route-handlers.md` with status/redirect, auth, content type, and
acceptance evidence; reconcile the column-level schema map against the
ordered setup manifest.

### AH-05 — Build the behavior crosswalk

Owner: PM. Classify every capability as preserve, redesign internally, defer,
or retire, with acceptance evidence and approval gates. Acceptance:
`docs/behavior-crosswalk.md` has no unclassified core capability.

Next action: review the preserve/redesign/defer/retire classifications and
identify any behavior that requires an explicit URL, API, schema, OAuth, or
vendor approval.

### AH-06 — Approve the architecture — complete

Owner: human + PM. Compare the React, Node, MySQL, auth, media, validation,
migration, and test choices against Hostinger and the parity requirements.
Acceptance: `docs/architecture-gate.md` and `docs/dependencies.md` are
approved before package installation.

Decision: React/Vite/TypeScript, Express/Node/TypeScript, MySQL through
`mysql2`, project-owned SQL migrations, Zod, Helmet, same-origin intent,
server-side sessions with secure cookies and CSRF, and deterministic local
integration doubles. See `DECISIONS.md` and `docs/dependencies.md`.

Hostinger deployment and the production PHP database remain separate gates.

The test stack and release evidence must follow `docs/testing-strategy.md`.
Security controls and their evidence must follow `docs/security-model.md`.

### AH-06a — Local workspace and run command — complete

Owner: engineer + QA. Provide a database-independent React/Vite frontend and
Express API with one root development command. Acceptance: `npm install`,
`npm run dev`, `npm run typecheck`, `npm run test`, and `npm run build` work;
the API has a health endpoint; startup never reads or connects to the copied
production `.env`; and no Hostinger deployment is performed.

Completed: workspace manifests, Vite React shell, Express health endpoint, API
test, and `scripts/dev.mjs` are present. `npm install`, `npm run build`,
`npm run typecheck`, `npm run test`, and a local `npm run dev` smoke test pass.
Next action: add the first approved public-shell slice after PM/QA review, then
create the isolated rewrite-development and disposable-test database targets
before database-backed features.

### AH-06b — Keep the local workspace reproducible — complete

Owner: engineer; QA: repository verification. The root lockfile and workspace
scripts provide the documented `npm install`, `npm run dev`, `npm run build`,
`npm run typecheck`, and `npm run test` workflow. Acceptance evidence is the
clean install, passing checks, and local frontend/API smoke test recorded in
the current handoff.

### AH-06c — Establish local configuration and logging boundaries — active

Owner: engineer; QA: security review. Add safe configuration parsing, redacted
startup diagnostics, request error handling, bounded JSON payloads, and a
clear distinction between readiness and database connectivity. Acceptance:
missing optional local configuration gives truthful errors, secrets never
appear in logs or bundles, and startup remains database-independent until an
explicitly named rewrite database is configured.

Next action: PM groom AH-06c, then have the engineer implement it and QA verify
it before the public-shell slice.

## Core-first implementation sequence

The first implementation gate is defined in `docs/local-mvp-scope.md`.

### AH-07 — Public shell and canonical content

React shell, site settings, navigation, public pages, canonical URLs, and
redirect behavior.

### AH-08 — Identity and authorization

Sessions, authentication providers, profiles, admin authorization, protected
content, secure cookies, CSRF, and rate limits.

### AH-09 — CMS and media

Pages, drafts, system-page protections, navigation ordering, media metadata,
uploads, content inspection, and media delivery.

### AH-10 — Blog and publishing

Posts, categories, comments, feeds, search, scheduled publishing, and
human-initiated syndication with truthful provider failures.

### AH-11 — Artwork and immersive surfaces

Artwork, versions, AI boundaries, exhibits, collections, exports, camera/audio
permission states, and reduced-motion/accessibility behavior.

### AH-12 — Migration reconciliation and release readiness

Repeatable migration, route-by-route parity, backup/restore, security checks,
browser evidence, and Hostinger deployment readiness. Domain cutover remains
a separately approved phase.

## Verification ownership

PM maintains scope and acceptance evidence. Engineers implement only approved
tasks and document decisions. QA verifies migration, API, browser,
accessibility, security, and failure-path evidence. The main session remains
the orchestrator and must read the root guidance plus relevant memory topics.

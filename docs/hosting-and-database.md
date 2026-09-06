# Hosting and Database Feasibility

Status: historical/current-PHP hosting context. Hostinger hosts the existing
PHP application and its production MySQL database; it is not the deployment
target for the React/Node rewrite. Replit with PostgreSQL is the approved
rewrite target. No Hostinger deployment task or validation is required for the
rewrite.

The rewrite is a React application with a secure Node.js backend and PostgreSQL
on Replit. The existing Hostinger PHP/MySQL application remains the read-only
source during migration and coexistence.

## Current account assumption

The existing PHP application is hosted on a Hostinger Cloud Startup account.
Its production MySQL database remains the authoritative read-only source during
the rewrite migration. Credentials remain in ignored configuration and are not
part of this record.

Public Hostinger documentation describes managed Node.js applications and
MySQL support for Web/Cloud hosting. Published plan limits are directional
only; exact Node process behavior, resource limits, and deployment controls
will be verified later when deployment is actually considered.

Current public Node.js guidance says Cloud plans can deploy a Node.js
application from GitHub or file upload, select a Node version, configure
environment variables, inspect runtime logs, and redeploy. This supports
investigating the requested shape, but it does not by itself prove that this
account can serve a React build and long-running API process together.

## Account-specific evidence supplied by the user

The user confirmed that this is the Hostinger Cloud Startup account and that
creating a Node/React application is done through `New Website`, selecting the
appropriate application option, and assigning the repository. The normal
runtime selection is Node `20.x`. Environment-variable names and values can be
entered as Hostinger secrets. An existing production MySQL database is already
available for this rewrite; no new database should be created for it.

The user also identified the sibling `node-portfolio` repository as a working
Node application on the same account. Its checked-in configuration records the
observed deployment shape: `npm install` for installation,
`server.bundle.js` as the entry file, and a bundled Express server started with
`node server.bundle.js`. The user confirmed that commits pushed to its remote
repository are automatically synchronized by the associated Hostinger Node
application (auto-deployment). This is a feasibility reference, not an
instruction to copy its application code or secrets into this rewrite.

The supplied Hostinger screenshot is evidence, not executable instructions.
It visibly shows daily backups, runtime logs, a database connection surface,
and plan/resource panels showing 200 GB disk, 2,000,000 inodes, 10 web apps,
17.74 GB disk usage, 94.7K inode usage, 2 web apps in use, 4% CPU, and 676 MB
memory at the displayed measurement. It also shows desktop/mobile performance
scores of 99/81 for that application. These values are recorded as observed
account evidence and are not treated as limits for this rewrite unless
Hostinger exposes them as such.

The evidence does not establish this rewrite's final start command, process
model, database network policy, restore procedure, cron behavior, or failure
handling. Those remain explicitly marked deployment-time questions. The
screenshot contains no rewrite credentials and is not copied into the
repository.

Hostinger's general framework guidance also contains a React caveat focused on
server-side rendering and VPS requirements. Treat that as a compatibility
question: the architecture gate must verify whether a client-rendered React
build served by a managed Node web app is accepted, rather than assuming that
“React supported” means every React deployment shape is supported.

## Safety boundary

Ignored database configuration contains the shared MySQL backend currently used
by PHP. It must never be printed, committed, or bundled, but the React/Node
runtime must be able to use it during coexistence. A separate disposable test
target remains required for automated destructive and migration verification.

## Local pre-deployment verification

The repository's local production-readiness gate has been exercised without
contacting Hostinger: `npm run release:verify` passed typecheck, API tests, the
web build, repository safety, discovery inventory, and development smoke. The
single-process production entry path is `npm run build && npm start`; a fresh
local run served `/`, `/admin/pages`, and built assets, returned 200 from
`/health`, and preserved JSON 404 responses for unknown `/api/*` routes. The
development smoke verifier also started and cleaned up the API and React/Vite
processes on disposable loopback ports. This proves the local build/start
boundary only; it is not evidence of Hostinger runtime behavior.

## Production-readiness assessment — 2026-09-01

Result: **Replit implementation readiness is local-only**. The local web-app
release gate is green; Replit deployment-operation evidence is a later release
gate and Hostinger is not a rewrite target.

The repository's production shape is compatible with the documented Node.js
workflow: `npm run build` produces `apps/web/dist`, and `npm start` launches the
Express process through `scripts/start.mjs`, which passes `WEB_DIST_DIR` to the
API. The API accepts Hostinger-style `DB_*` variables or an explicit MySQL
`REWRITE_DATABASE_URL`, and serves the React build and API from one process.
These are locally verified repository facts, not a Hostinger deployment proof.

The current GitHub reconciliation leaves four rewrite issues open:
[AH-13/#51](https://github.com/cfornesa/augment-humankind-react-node/issues/51),
[AH-14/#52](https://github.com/cfornesa/augment-humankind-react-node/issues/52),
[AH-16/#53](https://github.com/cfornesa/augment-humankind-react-node/issues/53),
and [AH-15/#54](https://github.com/cfornesa/augment-humankind-react-node/issues/54).
#51 is ready for contract grooming based on the user's approved Replit/
PostgreSQL decision; #52–#54 are ready for sequential implementation after
that contract pass. Account-specific Replit observations are later deployment
evidence, not implementation prerequisites. No GitHub Actions workflow run is
claimed for the current local commits.

The exact next action for the selected path is PM grooming of #51, followed by
the Replit runtime contract and PostgreSQL implementation sequence. Hostinger
validation remains deferred unless the deployment target changes.

## Backlog-session readiness evidence — 2026-09-01

The required root verification commands passed from the dependency-installed
workspace: `npm run typecheck`, `npm run test` (181 passed, 7 skipped), and
`npm run build`. `npm run release:verify` also passed typecheck, API tests, web
build, repository safety, discovery inventory, and disposable development
smoke. `npm run dev` launched the API on port 3001 and Vite on localhost:5173
and was stopped with SIGINT after launch verification. The initial unprivileged
test attempt failed on sandbox loopback `EPERM`; the elevated retry passed, so
the failure is classified as a verification-environment boundary, not a
product defect.

Readiness result: local web-app deployment and local automated verification are
READY; intended functionality is INCOMPLETE because four rewrite issues remain
open; approved-browser/CI evidence is not claimed beyond the repository's
recorded local/browser evidence; Replit implementation is ready to proceed,
while account-specific Replit deployment evidence remains a later release
gate. Hostinger is deferred. No production deployment, cutover, shared-
database write, or schema change was performed.

## Hosting-option clarification — 2026-09-01

The account-specific Hostinger workflow is more concrete than the earlier
generic feasibility language implied. The owner can select the install command
and start/entry file in hPanel, load secrets directly into Hostinger, and use
the existing Hostinger MySQL database. The rewrite's compatible settings are
therefore `npm install`, `npm run build`, and `npm start` (with the Node entry
path resolved through `scripts/start.mjs`), subject to the controlled runtime
validation listed above.

React does not make PostgreSQL intrinsically more native than MySQL. The
database is consumed by the Node/API layer; the meaningful trade-off is the
cost and risk of migrating this rewrite's existing MySQL-compatible SQL,
shared-database parity, and data before gaining another platform's scaling
model.

Replit is the selected primary planning target because the project already has
operational familiarity with React applications there and its current
publishing model offers
Autoscale for variable traffic and Reserved VM for continuously running
workloads, and its published filesystem is not a durable data store. Appwrite
Education is a valuable available option, but using Appwrite as the primary
backend would replace or substantially rework the current Express/MySQL
backend, authentication, storage, and operational boundaries; it is not a
drop-in host for this repository. Hostinger remains a viable fallback and
potential static-frontend location, while Appwrite remains an optional service
boundary rather than a second source of truth. The next step is to verify the
Replit deployment contract and then execute the staged migration work.

The implementation audit found these concrete Replit-target gaps:

- The API imports `mysql2/promise` directly and uses MySQL-specific SQL and
  schema semantics, including `INSERT IGNORE`, `ON DUPLICATE KEY UPDATE`,
  `DATE_ADD`, `TIMESTAMPADD`, MySQL locking/upsert behavior, `ENUM`,
  `AUTO_INCREMENT`, `JSON`, and `LONGBLOB`. Replit PostgreSQL would require an
  approved driver/query strategy and compatibility migration.
- The React client currently makes relative same-origin requests throughout
  the application, while sessions and CSRF use same-origin cookies. A
  Hostinger frontend with a Replit API needs an explicit API origin, CORS,
  cookie, CSRF, OAuth callback, media, and download contract.
- The server currently calls `app.listen(port)` without an explicit public
  host. Replit publishing requires the deployment-provided port and a public
  interface such as `0.0.0.0`; health-check timing must also be verified.
- Media and site assets use database-backed binary data today. Replit's
  published filesystem is not durable, so database blobs or durable object
  storage must be selected and tested for size, latency, backup, and cost.
- Scheduled publishing and feed refresh are protected HTTP cron endpoints.
  Replit scheduled deployment or another scheduler must be verified for
  authentication, idempotence, timeout behavior, and failure observability.

These findings are tracked by AH-15/#54 (PostgreSQL compatibility), AH-16/#53
(portable runtime and split frontend/API), AH-14/#52 (exact-content migration),
and AH-13/#51 (Replit architecture and deployment prerequisites).

## Questions to answer before Hostinger deployment

1. Which Hostinger plan is active, and does it provide a supported Node.js
   runtime for long-running backend processes, or only static/PHP hosting?
2. If Node.js is supported, how are process isolation, TLS, environment
   secrets, logs, restarts, and database network access configured?
3. Which managed or self-hosted database is available on that plan, and what
   backups, access controls, encryption, and migration workflow does it offer?
4. Can the React build be served as static assets while the API runs under a
   separate origin or reverse-proxied path without weakening cookies, CORS, or
   CSRF protections?
5. Does this account expose the Node.js Web App workflow for Cloud Startup,
   and can its start/build commands keep the API process healthy after
   redeploy and restart?
6. Can hPanel cron invoke a protected application job endpoint or a Node
   command safely, and where are its output and failure records visible?
7. Is the database backup/import path phpMyAdmin-only for this account, and
   is SSH required when an export exceeds the documented phpMyAdmin size
   threshold?

## Explicit non-decisions

- No database schema has been designed.
- No public URL structure has been selected.
- No OAuth provider or external vendor has been selected.
- The local React/Vite + Express/Node + MySQL dependency direction is approved;
  Hostinger-specific deployment dependencies remain unselected.
- No deployment or GitHub publication has been performed.

## Candidate shapes to evaluate later

- Hostinger serves the React static build and Node API, with a Hostinger
  database if the plan supports secure Node execution and private DB access.
- Hostinger serves the React static build while the API and database run on a
  separately secured service, if the plan cannot safely run Node.
- A Hostinger-compatible PHP/static delivery remains a fallback only if Node
  hosting is unavailable; this would not satisfy the requested architecture
  without an explicit change of direction.

Public guidance indicates that MySQL databases can be created in hPanel and
imported through phpMyAdmin; it also documents SSH as the path for larger
imports. Cron jobs are available on Web/Cloud plans, while VPS provides deeper
process control. These are feasibility signals, not account verification.

These questions are deployment-readiness questions, not blockers for local
architecture or implementation. They must be answered before production
deployment, domain reuse, or a Hostinger-specific build configuration.

## Official references

- https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/
- https://www.hostinger.com/support/which-databases-and-data-tools-are-supported-at-hostinger/
- https://www.hostinger.com/support/6976044-parameters-and-limits-of-hosting-plans-in-hostinger/
- https://www.hostinger.com/support/connecting-a-hostinger-mysql-database-to-a-node-js-application/
- https://www.hostinger.com/support/node-js-hosting-options-at-hostinger/
- https://www.hostinger.com/support/how-to-use-node-js-runtime-logs-at-hostinger/
- https://www.hostinger.com/support/how-to-add-environment-variables-during-node-js-application-deployment/
- https://www.hostinger.com/support/hpanel/cron-jobs/
- https://www.hostinger.com/support/mysql-databases/importing-and-exporting-databases/
- https://www.hostinger.com/support/which-programming-languages-and-frameworks-are-supported-at-hostinger/

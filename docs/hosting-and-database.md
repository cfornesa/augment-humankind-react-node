# Hosting and Database Feasibility

Status: local-MVP planning. Hostinger deployment validation is a later release
gate. The production MySQL database used by the existing PHP application is the shared application backend during
coexistence and may be configured explicitly for the React/Node runtime; no
unapproved schema change or destructive operation is authorized by this
document.

The rewrite must be a React application hosted on Hostinger, with a secure
Node.js backend and a proper database. This repository does not yet encode a
framework, database engine, authentication provider, or deployment topology.

## Current account assumption

The intended eventual target is Hostinger Cloud Startup. The currently known
account facts are sufficient for local planning: environment variables can be
entered through hPanel and MySQL databases can be created. The production MySQL
credentials are already in the copied `.env`. That database remains
live: it is the rewrite's authoritative read-only parity source, not a target
for local writes, tests, imports, or migrations.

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

Result: **not production-ready for Hostinger publication**. The local web-app
release gate is green, but the account-specific deployment gate is incomplete.

The repository's production shape is compatible with the documented Node.js
workflow: `npm run build` produces `apps/web/dist`, and `npm start` launches the
Express process through `scripts/start.mjs`, which passes `WEB_DIST_DIR` to the
API. The API accepts Hostinger-style `DB_*` variables or an explicit MySQL
`REWRITE_DATABASE_URL`, and serves the React build and API from one process.
These are locally verified repository facts, not a Hostinger deployment proof.

The current GitHub reconciliation leaves only [AH-12c/#19](https://github.com/cfornesa/augment-humankind-react-node/issues/19)
open. Its required Hostinger evidence is still missing: a controlled account
validation of the exact build/start settings, secret loading, restart and
redeploy behavior, MySQL connectivity, backups/imports, cron, runtime health,
and same-origin cookie/CORS/CSRF behavior. No GitHub Actions workflow run is
associated with the current local HEAD (`bd0162307e3535e674b7d5b466ffc933246360fe`),
so CI evidence for these local commits is also not claimed.

The exact next action is to obtain explicit authorization for a controlled
Hostinger validation window, then capture redacted evidence for every AH-12c
criterion without creating a database, changing schema, cutting over a domain,
or writing shared production data. Until that occurs, the release may be
considered locally reproducible but must not be labeled Hostinger- or
production-ready.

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

Replit is the strongest scalability candidate if the project accepts a
database and deployment migration: its current publishing model offers
Autoscale for variable traffic and Reserved VM for continuously running
workloads, and its published filesystem is not a durable data store. Appwrite
Education is a valuable available option, but using Appwrite as the primary
backend would replace or substantially rework the current Express/MySQL
backend, authentication, storage, and operational boundaries; it is not a
drop-in host for this repository. The recommended sequence is therefore to
keep Hostinger as the lowest-risk first publication target, preserve a portable
HTTP/API and environment boundary, and evaluate Replit Autoscale or Appwrite
only as an intentional migration when traffic, cost, or operational needs
justify it.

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

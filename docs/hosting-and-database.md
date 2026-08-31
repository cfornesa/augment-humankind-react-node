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

## Observed evidence from a separate application

Screenshots supplied on 2026-08-29 show another application on the user's
Hostinger account or a similar account. They are evidence only, not setup
instructions for this repository and not proof of this rewrite's deployment
configuration. Visible signals include a running Node application with
auto-deployment, Node `20.x`, custom build/output settings, runtime logs, a
database connection surface, daily backups, SSL/CDN and malware-protection
indicators, and account panels showing 200 GB disk, 2,000,000 inodes, and
10-web-app capacity.

This strengthens the case that Hostinger Node deployment is plausible, but
does not establish this rewrite's start command, process model, database
network policy, restore procedure, cron behavior, or available resources.
Those remain a later deployment gate. The screenshots contain no rewrite
credentials and are not copied into the repository.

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

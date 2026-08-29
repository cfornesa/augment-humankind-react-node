# Pre-Implementation Runbook

This runbook is the handoff from discovery to architecture approval. It is
deliberately written so an agent cannot accidentally connect the rewrite to
the live PHP database or install an unapproved dependency.

## Completed locally

- Reconciled the inherited task and process documents.
- Recorded the legacy product inventory and preserve/redesign/defer/retire
  crosswalk.
- Cataloged all 323 legacy routes, handlers, and feature gates.
- Documented source schema domains, migration layers, and provenance rules.
- Added architecture alternatives without selecting one.
- Verified the target `.env` is ignored and untracked, and the repository has
  no configured remote.

## Later Gate — Hostinger deployment evidence

Hostinger deployment is intentionally deferred. The known facts that
environment variables can be entered in hPanel and MySQL databases can be
created are enough to continue local planning. Do not delay the local MVP for
deployment screenshots. Before eventual deployment, capture the following
from hPanel without exposing passwords, tokens, or connection strings:

| Evidence | Why it matters | Resolves |
|---|---|---|
| Plan name and resource limits | Confirms Node, RAM/CPU, storage, database, and website limits | AH-02 |
| Node.js Web App creation screen | Confirms the managed workflow is available | AH-02 |
| Supported Node versions | Constrains eventual deployment runtime | AH-02 |
| Build/start command fields | Confirms how React and API processes can run | AH-02/AH-06 |
| Environment-variable screen | Confirms secrets stay outside Git | AH-02 |
| Runtime logs/restart/redeploy controls | Confirms operations and failure diagnosis | AH-02/AH-06 |
| MySQL management and phpMyAdmin screen | Confirms database creation/import path | AH-02/AH-03 |
| Cron setup and execution-output screen | Confirms scheduled publishing/feed refresh | AH-02 |

Redact database names if they reveal production topology, and never send the
copied `.env` or screenshots containing its values.

## Gate A — Database isolation

Only after explicit naming approval:

1. Create a rewrite-development MySQL database and a disposable rewrite-test
   MySQL database in hPanel.
2. Create separate least-privilege credentials for each database.
3. Store those values in separately named local environment files that are
   ignored by Git. Do not modify or reuse the copied target `.env`.
4. Obtain a read-only legacy export using a dedicated read-only account.
5. Record export timestamp, checksum, source schema/migration version, and
   byte size without recording secrets.
6. Import only into rewrite-development, then create a sanitized test copy.
7. Verify counts, foreign keys, ownership, timestamps, slugs, redirects,
   drafts, versions, provenance, and media hashes.

Stop immediately if the selected database name, host, credential, or command
could refer to the live PHP database. Do not run setup scripts from `legacy/`
until their target is independently confirmed as non-production.

## Gate B — Architecture review — complete for the local stack

Review `docs/architecture-options.md` and `docs/architecture-gate.md`, then
record one selected shape and its rejected alternatives in `DECISIONS.md`.
Before installation, update `docs/dependencies.md` with each dependency’s
purpose, data exposure, failure impact, version policy, and self-hosted
alternative.

The local review selected React/Vite/TypeScript, Express/Node/TypeScript,
MySQL through `mysql2`, SQL migrations with a project-owned runner, Zod,
Helmet, same-origin intent, server-side sessions with secure cookies and CSRF,
and deterministic local integration doubles. Exact session storage, OAuth,
media storage, public API contracts, and schema remain separate approval gates.

## Gate C — Implementation authorization — open for non-database scaffolding

The architecture approval authorizes local workspace scaffolding and
database-independent implementation. Database-backed work, migration imports,
authentication providers, schema changes, and write-heavy features wait for
isolated rewrite-development and disposable-test database targets. The later
Hostinger gate is not required for this local work. The first product slice is
the public shell, site settings, navigation, pages, and canonical URL behavior;
it must remain compatible with the route and behavior records.

## Evidence record

Update `_docs/tasks.md`, `BACKLOG.md`, and the relevant decision/document when
each gate changes state. Keep screenshots and account-specific values out of
Git unless they contain no sensitive information and are explicitly needed as
documentation.

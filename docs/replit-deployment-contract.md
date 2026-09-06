# Replit deployment contract

Status: approved target, implementation boundary for GitHub #51

This document records the initial deployment contract for the React/Node
rewrite. Replit is the selected hosting architecture and PostgreSQL is the
authoritative application database. Hostinger is not a deployment target for
the rewrite; its existing MySQL service is retained only as the read-only
coexistence and migration source described by #52.

## Runtime shape

- The initial deployment is one Node.js/Express process. It serves the API and
  the built React output from `apps/web/dist` through `WEB_DIST_DIR`.
- The process must listen on Replit's `PORT` and the public container
  interface, rather than assuming a local development port or loopback-only
  binding. Local development continues to use the root `npm run dev` launcher
  with API port 3001 and web port 5173.
- The deployment build runs the web typecheck and Vite production build. The
  runtime does not run database migrations implicitly. Migration execution and
  rollback rehearsal belong to #52.
- `/health` is the credential-free liveness endpoint. `/health/database` is a
  separate database readiness probe and must not expose connection details.
- Development, preview/test, and published production use separate database
  targets and secret sets. No local `.env`, fixture value, or development
  database is promoted implicitly.

The current server already supports `WEB_DIST_DIR`, serves static output when
configured, exposes both health endpoints, and keeps migrations outside
startup. Public-interface binding and the final Replit start configuration are
implementation work in #53 and deployment evidence is a later release gate.

## Secret contract

Values must be supplied through Replit Secrets (or the equivalent isolated
environment mechanism during local verification). This record intentionally
contains names only:

- Database: Replit's PostgreSQL `DATABASE_URL` secret. Explicit `DB_HOST`,
  `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS` with `DB_DIALECT=postgres` are
  supported for isolated verification only.
- Replit-managed PostgreSQL URLs may include `sslmode=require`; the runtime
  must preserve that requirement when constructing the `pg` pool rather than
  reducing the URL to host, port, and credentials.
- Application security: `SESSION_SECRET`, `CRON_SECRET`, and
  `AI_SETTINGS_ENCRYPTION_KEY` when encrypted provider settings are enabled.
- Optional provider credentials: each configured `*_CLIENT_ID` and
  `*_CLIENT_SECRET`, `AI_PROVIDER_API_KEY`, and the configured AI endpoint/model.
- Production mail: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and
  `SMTP_FROM` when email delivery is enabled.

Secret values must never be committed, written to logs or startup summaries,
bundled into the React output, or copied into fixtures. The repository safety
scan and tests asserting redacted startup diagnostics are the local evidence;
Replit secret configuration and published-log inspection are deployment-only
evidence. `.env.example` may contain placeholders and names only.

## Durable data and portability

PostgreSQL is the source of truth for users, sessions, content, settings,
projects, versions, audit data, job state, and migration metadata. Published
filesystem storage is ephemeral: required media and exported artifacts must be
stored in PostgreSQL or an explicitly durable, portable storage boundary, not
assumed to survive a restart or redeploy. The exact MySQL-to-PostgreSQL schema,
media-blob, JSON, slug, redirect, soft-delete, draft, and provenance mapping is
#52/#54 scope.

## Jobs

Jobs use authenticated endpoints with bounded work, idempotency keys or
durable claim state, and observable success/failure records. The scheduling
mechanism used by the published Replit deployment is a deployment-time choice
to verify; scheduler configuration, restart behavior, logs, and retry evidence
are not prerequisites for local implementation. Job implementation and browser
verification are #53 scope.

## Origin and security boundary

The preferred deployment is same-origin: Express serves the React build and
API, so cookies, CSRF protection, OAuth callback URLs, media, and downloads
share one public origin. If Replit configuration requires separate origins,
#53 must explicitly configure the allowlist, CORS, cookie attributes, CSRF
origin checks, TLS, OAuth redirects, media access, and download authorization.
No wildcard origin or weakened cookie/CSRF policy is permitted.

## Rollback boundary

Application rollback means selecting a prior build/runtime version. Database
rollback is a separate operation requiring a reviewed backward-compatible
migration strategy or a disposable backup/restore rehearsal. A code rollback
must not silently reverse committed user data, and a database restore must not
be treated as an application deployment. #52 owns rehearsal evidence and the
cutover checklist.

## Local evidence for #51

The issue-level verification command is `npm run release:verify`. It runs the
web/API typecheck, API tests, web build, repository safety scan, discovery
inventory, and disposable development API/web startup smoke. It uses no
production credentials and does not write to the shared MySQL source. A
redacted report may be generated with `RELEASE_REPORT_FILE`; it must not be
committed when it contains environment-derived output.

The report links the downstream work explicitly: #54 implements PostgreSQL
access and compatibility, #52 implements migration/parity/rollback, and #53
implements portable runtime, durable media/jobs, and browser security checks.
Replit account limits, deployment logs, restart/scheduler behavior, and
published rollback are later deployment-only evidence. Former #19 is closed as
not planned and is not a rewrite task.

## Publish schema-gate repair

The retained `art_piece_versions` history permits duplicate
`version_number` values. The constraint named
`art_piece_versions_piece_version_unique` is therefore target-only drift and
must not be added during a publish. The PostgreSQL migration
`0005-remove-invalid-version-uniqueness.sql` removes that constraint
idempotently without deleting or rewriting rows. The related
`0006-remove-invalid-ai-personas-fk.sql` repair removes the target-only
`ai_personas_user_id_fkey`, because legacy `ai_personas.user_id` values are
not safely mappable to rewrite user IDs. Apply both repairs to the Replit
development database, confirm the schema review no longer proposes either
constraint, and only then republish. Never select the schema gate's delete-data
option as a repair.

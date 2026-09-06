# Production-readiness report — 2026-09-01

## Current assessment — 2026-09-06

This supersedes the historical assessment below. Result: **NOT PRODUCTION-READY
YET**. The local application, schema-repair contracts, and CI are green, and
the operator reports a successful Replit republish. The required post-publish
credential-free smoke has not been executed from this workspace because
`PUBLISHED_APP_URL` is unavailable; do not infer its result from republish
success alone.

### Current evidence

| Dimension | Evidence | Result |
|---|---|---|
| Local typecheck | `npm run typecheck` | PASS |
| Local tests | `npm run test` — 237 API passed, 8 skipped; 16 web passed | PASS |
| Local build | `npm run build` | PASS |
| Local deployment | `npm run dev`; web `/` 200, API `/health` 200; `/health/database` 503 because no local DB is configured | PASS for liveness / expected database boundary |
| Replit runtime contract | `npm run replit:verify` | PASS; bind/SPA/CORS/secrets checks |
| Schema repair contracts | `npm run db:parity:contract` — 8/8 | PASS |
| Safety/discovery | `npm run safety:verify`, `npm run discovery:verify` | PASS |
| CI | GitHub CI run for `5d236f2` completed successfully | PASS |
| Published smoke | `npm run smoke:published` | NOT RUN; `PUBLISHED_APP_URL` missing |

### Current backlog and next actions

- #64 is the only open GitHub issue. Its schema repairs and republish are
  reported complete; QA remains open until the six-route published smoke is
  captured.
- #53 is closed after the successful published Replit Cloud Run deployment.
- Run `PUBLISHED_APP_URL=<authoritative-published-origin> npm run
  smoke:published` from a trusted shell. If all six probes return 200 with
  valid bounded shapes, post the redacted output to #64 and close it after
  remote-state verification.
- Until that evidence exists, retain the readiness result as NOT
  PRODUCTION-READY and do not promote or close the remaining issue.

Historical verification report. The 2026-09-05 source-only distillation did not
rerun these checks and found additional scope: #54 requires base-schema and
PostgreSQL harness/guard fixes; #55 owns missing CI/web-suite gates; #56/#58
own residual authoring/discovery parity; #57 adds agentic authoring. #53 still
owns deployment evidence. See `task-distillation.md` for the current complete
manifest. Earlier “only two verification boundaries remain” wording below is
superseded; no fresh readiness claim is made here.

Project: `cfornesa/augment-humankind-react-node`

## Result

Not production-ready yet. The local application and Replit-oriented runtime
checks pass, but two required external/data verification boundaries remain:
the full migrated PostgreSQL dataset must be verified in an isolated Replit
development/test database, and the published Replit deployment must be
verified for secrets, health, logs, restart/redeploy, and rollback behavior.
Hostinger is not a deployment requirement; it remains only the current PHP
application's read-only MySQL migration source.

## Local evidence

| Check | Result |
|---|---|
| `npm run typecheck` | PASS |
| `npm run test` | PASS — 15 files, 188 passed, 7 expected skips |
| `npm run build` | PASS |
| `npm run dev:verify` | PASS — API and Vite development smoke |
| `npm run release:verify` | PASS — six checks, no skips |
| `npm run replit:verify` | PASS — explicit bind/port, health, built shell, redacted logs |
| Split-origin build with `VITE_API_ORIGIN` | PASS |
| Exact-origin CORS/preflight tests | PASS; no wildcard access |
| Browser shell QA | PASS; expected unavailable-database state, no warning/error logs |
| Disposable PostgreSQL migrations | PASS — apply and idempotent replay |
| PostgreSQL composite-key adapter smoke | PASS — insert/upsert/query |

## CI and publication evidence

- CI: no `.github/workflows/ci.yml` exists in this checkout, so CI evidence is
  unavailable and must not be inferred from local checks.
- Published Replit deployment: not connected to this workspace; health,
  production-vs-preview Secrets isolation, logs, restart/redeploy, and rollback
  remain unverified.
- Production database/cutover: not attempted and not authorized.
- Hostinger: not accessed, modified, or required for this readiness result.

## Remaining issues

- #54 / AH-15 — handed-off / verification-bound. Run full application-dataset PostgreSQL
  route, integration, concurrency, rollback, media/content parity, and
  reconciliation checks against an isolated Replit PostgreSQL target.
- #53 / AH-16 — handed-off / verification-bound. Verify the published Replit runtime,
  environment isolation, scheduler/job behavior, logs, restart/redeploy, and
  rollback procedure.

No issue is silently omitted or duplicated. Former #19 is closed as
`not_planned` and retained only as an alternative historical Hostinger option.

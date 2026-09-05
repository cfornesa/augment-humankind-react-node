# AH-16 / GitHub #53 — Portable Replit runtime and split-origin boundary

Current reconciliation (2026-09-05): #53 remains OPEN as the later published
deployment verification gate. Local QA passed at 890a2f4 according to the issue
comments and readiness report; the pending-local-QA wording below is historical.
Current full matrix: `docs/github-issues.md`; order and triage:
`docs/task-distillation.md`. Do not select this deployment-bound issue before
ready local parity/agentic work or infer deployment authorization from planning.

## PM-groomed scope

Replit is the approved deployment architecture. The rewrite may run as one
same-origin Node process serving the built React application or as separately
deployed React and Node services. Hostinger is not a deployment target for the
rewrite and has no acceptance criterion here; its current PHP application is
only the read-only migration source owned by #52.

## Acceptance matrix

- [ ] The API binds to the deployment-provided `PORT` and public interface,
  starts as a long-running process, and passes health checks within the
  platform timeout.
- [ ] The frontend has explicit build-time API-origin configuration for
  same-origin and split-origin operation; API, media, download, OAuth, and
  canonical paths use the configured boundary.
- [ ] Split-origin CORS, credentials, cookie attributes, CSRF validation,
  origin allowlists, OAuth callbacks, and preflight behavior are secure and
  tested without wildcards.
- [ ] Production secrets are documented by name and loaded from Replit
  Secrets; production and preview/development environments remain distinct.
- [ ] Media and generated artifacts use durable database or object storage;
  required runtime data does not depend on the published filesystem.
- [ ] Cron endpoints/scheduled jobs are authenticated, bounded, idempotent,
  observable, and documented for publishing/feed refresh.
- [ ] Replit build/start settings, health behavior, logs, restart/redeploy,
  and rollback evidence are verified with redacted deployment evidence.

## Status

HANDED-OFF / VERIFICATION-BOUND — All automated local engineering, web unit tests (`apps/web/src/origin.test.ts`), split-origin routing, exact CORS/cookie attributes, and comprehensive Replit runtime verifier (`scripts/verify-replit-runtime.mjs`) are complete and passing in commit `bbb95ec`.

Automated suites verified:
- `npm run typecheck`: PASS
- `npm run test --workspace @augment-humankind/api`: PASS (15 files, 188 passed, 7 skipped)
- `npm run test --workspace @augment-humankind/web`: PASS (2 files, 7 passed)
- `npm run replit:verify`: PASS (liveness `/health`, database readiness `/health/database`, shell 200, API 404, CORS 204, cron auth 403, secrets redacted)
- `npm run safety:verify`: PASS (826 files scanned, 0 secrets)
- `npm run discovery:verify`: PASS (0 mismatches)

GitHub issue #53 remains OPEN under terminal status `handed-off` strictly for operator manual actions in the published Replit environment.

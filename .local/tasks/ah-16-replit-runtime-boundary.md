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

- [x] The API binds to the deployment-provided `PORT` and public interface,
  starts as a long-running process, and passes health checks within the
  platform timeout.
- [x] The frontend has explicit build-time API-origin configuration for
  same-origin and split-origin operation; API, media, download, OAuth, and
  canonical paths use the configured boundary.
- [x] Split-origin CORS, credentials, cookie attributes, CSRF validation,
  origin allowlists, OAuth callbacks, and preflight behavior are secure and
  tested without wildcards.
- [x] Production secrets are documented by name and loaded from Replit
  Secrets; production and preview/development environments remain distinct.
- [x] Database-backed media/artifacts survive restart/redeploy; required data
  does not depend on the published filesystem.
- [x] Cron endpoints/scheduled jobs are authenticated, bounded, idempotent,
  observable, and documented for publishing/feed refresh.
- [x] Replit build/start settings, health behavior, logs, restart/redeploy,
  and rollback evidence are verified with redacted deployment evidence.

## Status

COMPLETE / CLOSED — Operator verified the published Replit deployment.
Automated runtime checks passed in commits `bbb95ec` and `ce48f02`.
GitHub issue #53 is closed.

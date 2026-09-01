# AH-16 / GitHub #53 — Portable Replit runtime and split-origin boundary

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

ENGINEERING COMPLETE — Replit binding, API-origin configuration, exact
split-origin CORS/cookie handling, environment documentation, deployment
settings, and a redacted runtime verifier are implemented. Local QA evidence
is pending the full `npm run replit:verify` run. Deployment-account evidence
remains a later production-readiness gate; no Hostinger authorization is
required.

# P0 — Restore production PostgreSQL availability and public content

## Goal

Restore database connectivity for the deployed React/Node application so the
public shell can load the MySQL-authoritative content from its PostgreSQL
production replica. Add a deployment-safe check that distinguishes API
liveness from database-backed page availability.

## Acceptance criteria

- [x] Identify and correct the deployed PostgreSQL connection/configuration
  failure without exposing credentials or adding a MySQL runtime fallback.
- [x] `GET /health/database` returns a successful, non-secret-bearing database
  readiness response in the published environment after the repair.
- [x] `GET /api/site`, `/api/navigation`, and the public home-page data paths
  return successful bounded responses against PostgreSQL; the home page renders
  configured content rather than an unavailable state.
- [x] A release verification explicitly fails when `/health` is healthy but a
  required database-backed public route is unavailable.
- [x] Record redacted production evidence, the rollback procedure, and the
  exact configuration names (never values) required by the deployment.
- [x] Record the deployed artifact revision and confirm it maps to the intended
  repository commit before declaring the repair complete.

## Out of scope

- MySQL-to-PostgreSQL full data migration and reconciliation, tracked by the
  paired data-parity issue.
- New schema/API/public URL/vendor decisions.

## Evidence and pending items

- **Status:** COMPLETE / QA PASS / CLOSED; GitHub #61 is closed as completed.
- **Initial evidence:** On 2026-09-06, the published shell and `/health`
  returned 200 while `/health/database` returned 503 with
  `reason:"connection_failed"` and `/api/site` returned 503
  `service_unavailable`.
- **Blocker class:** implementation/deployment defect.
- **QA evidence:** Replit artifact `ef81c2f3` remains the published artifact
  observed in the deployment UI. The approved retained-content import loaded
  41 mapped tables into the Replit Production Database; the read-only
  post-import verification reported zero count/digest mismatches and zero
  foreign-key orphan mismatches. The final credential-free smoke exited 0:
  `/`, `/health`, `/health/database`, `/api/site`, `/api/navigation`, and
  `/api/pages` all returned HTTP 200 with valid response shapes.
- **Rollback evidence:** PITR was enabled with a 7-day recovery window, and a
  local custom-format pre-import dump was captured with mode 0600. The import
  was transaction-guarded. Replit's later pre-publish schema gate proposed
  re-adding an incompatible uniqueness constraint, so the republish attempt
  was cancelled without selecting its destructive delete-data option; the
  already published artifact remained live and passed smoke.
- **Next action:** none for #61. Detailed evidence remains in redacted local
  reports; no secrets or raw production rows were recorded.
- **Durable memory link:** `.agents/memory/production-postgres-parity.md`.

## Discovery gate

- [x] Searched `_docs/tasks.md`, `.local/tasks/`, documentation, and the live
  GitHub open-issue list; no open issue covers the observed active outage.
- [x] GitHub issue: [#61](https://github.com/cfornesa/augment-humankind-react-node/issues/61).
- [x] Reconciled the approved production cutover, final smoke, and closed
  issue state.

## Constraints

- Stay within `apps/api/`, `apps/web/`, `scripts/`, docs, and deployment
  configuration; never modify `legacy/`.
- Do not disclose secrets, test against production destructively, or add an
  implicit MySQL fallback that conceals PostgreSQL failure.

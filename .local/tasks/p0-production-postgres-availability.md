# P0 — Restore production PostgreSQL availability and public content

## Goal

Restore database connectivity for the deployed React/Node application so the
public shell can load the MySQL-authoritative content from its PostgreSQL
production replica. Add a deployment-safe check that distinguishes API
liveness from database-backed page availability.

## Acceptance criteria

- [ ] Identify and correct the deployed PostgreSQL connection/configuration
  failure without exposing credentials or adding a MySQL runtime fallback.
- [ ] `GET /health/database` returns a successful, non-secret-bearing database
  readiness response in the published environment after the repair.
- [ ] `GET /api/site`, `/api/navigation`, and the public home-page data paths
  return successful bounded responses against PostgreSQL; the home page renders
  configured content rather than an unavailable state.
- [ ] A release verification explicitly fails when `/health` is healthy but a
  required database-backed public route is unavailable.
- [ ] Record redacted production evidence, the rollback procedure, and the
  exact configuration names (never values) required by the deployment.
- [ ] Record the deployed artifact revision and confirm it maps to the intended
  repository commit before declaring the repair complete.

## Out of scope

- MySQL-to-PostgreSQL full data migration and reconciliation, tracked by the
  paired data-parity issue.
- New schema/API/public URL/vendor decisions.

## Evidence and pending items

- **Status:** QA FAIL / OPEN; GitHub remains open.
- **Evidence so far:** On 2026-09-06, `https://augmenthumankind.com/` returned
  200 with the React shell, `/health` returned `{status:"ok", database:"configured"}`,
  while `/health/database` returned 503 with `reason:"connection_failed"` and
  `/api/site` returned 503 `service_unavailable`.
- **Blocker class:** implementation/deployment defect.
- **QA evidence:** Commit `0a174d3` preserves Replit PostgreSQL
  `sslmode=require` when constructing the runtime pool. Replit artifact
  `ef81c2f3` is published after syncing repository `main`; the redacted smoke
  now returns HTTP 200 for `/health/database`, `/api/site`,
  `/api/navigation`, and `/api/pages`, but classifies the content state as
  `empty_content`. The connection path is repaired; configured public content
  is still absent from the PostgreSQL target.
- **Next action:** keep #61 open while #62 supplies the separately guarded
  source-to-disposable-PostgreSQL parity evidence and an independently
  approved production cutover decision. No production import was performed.
- **Durable memory link:** `.agents/memory/production-postgres-parity.md`.

## Discovery gate

- [x] Searched `_docs/tasks.md`, `.local/tasks/`, documentation, and the live
  GitHub open-issue list; no open issue covers the observed active outage.
- [x] GitHub issue: [#61](https://github.com/cfornesa/augment-humankind-react-node/issues/61).
- [x] Reconciled QA FAIL and retained the issue open because the published
  PostgreSQL target is reachable but has no configured public content.

## Constraints

- Stay within `apps/api/`, `apps/web/`, `scripts/`, docs, and deployment
  configuration; never modify `legacy/`.
- Do not disclose secrets, test against production destructively, or add an
  implicit MySQL fallback that conceals PostgreSQL failure.

# P1 — Add production-safe database and parity observability

## Goal

Prevent a healthy process from masking unavailable database-backed public
content by adding a repeatable, credential-free production smoke contract and
release evidence workflow.

## Acceptance criteria

- [x] Define a credential-free published smoke command that checks the shell,
  database readiness, required public content routes, and expected response
  shape without disclosing data or secrets.
- [x] Make the check distinguish liveness, database connectivity, empty content,
  and route/schema failures in its redacted output and nonzero exit status.
- [x] Run it after deployment and document its operator-owned trigger, alert/
  handoff behavior, rollback decision, and evidence location.
- [x] Add deterministic local/CI coverage for the check's response
  classification; no CI job may contact production.

## Out of scope

- Automated production mutation, credentialed data comparison, or external
  monitoring vendor adoption.

## Evidence and pending items

- **Status:** COMPLETE / QA PASS; GitHub closed.
- **Evidence so far:** `/health` was 200 while `/health/database` and `/api/site`
  were 503 in production on 2026-09-06; existing runtime verification uses an
  intentionally unconfigured local database and cannot detect this outage.
- **QA evidence:** `npm run smoke:published:contract` passes all three
  deterministic tests. The authorized redacted published run exits nonzero for
  the current #61 database outage, proving the command detects it without
  leaking response bodies or credentials. Operator trigger, handoff, rollback,
  and evidence guidance are documented in `docs/production-smoke-runbook.md`.
- **Terminal status:** closed after `## QA: PASS` on GitHub; no follow-up is
  required for this issue.
- **Durable memory link:** `.agents/memory/production-postgres-parity.md`.

## Discovery gate

- [x] Searched the open GitHub list and current release scripts; no open issue
  owns this production-specific regression boundary.
- [x] GitHub issue: [#63](https://github.com/cfornesa/augment-humankind-react-node/issues/63).

## Constraints

- No production writes, secrets, raw content dumps, or new monitoring vendor.

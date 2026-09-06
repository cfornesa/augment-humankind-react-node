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

- **Status:** COMPLETE / QA PASS / CLOSED; GitHub #63 is closed as completed.
- **Evidence:** implementation and deterministic classifier tests are present;
  the final credential-free published smoke exited 0 with all six probes
  returning HTTP 200 after the approved production cutover. The operator
  trigger, redacted evidence location, rollback decision, and no-production-
  CI boundary are documented in the release scripts and local reports.
- **Next action:** none. No secrets, raw content dumps, or monitoring vendor
  were added.
- **Durable memory link:** `.agents/memory/production-postgres-parity.md`.

## Discovery gate

- [x] Searched the open GitHub list and current release scripts; no open issue
  owns this production-specific regression boundary.
- [x] GitHub issue: [#63](https://github.com/cfornesa/augment-humankind-react-node/issues/63).

## Constraints

- No production writes, secrets, raw content dumps, or new monitoring vendor.

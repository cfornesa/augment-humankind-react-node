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

- **Status:** PROPOSED / DEPENDENCY-BLOCKED by open #61; GitHub remains open.
- **Evidence so far:** the approved redacted published run checks the shell,
  liveness, database readiness, and public route shapes; after connectivity was
  restored it correctly classified the empty retained dataset as `empty_content`.
- **QA evidence:** implementation and deterministic contract tests are present;
  the published run currently reports `empty_content`, which is the unresolved
  #61/#62 boundary.
- **Next action:** after #61 genuinely passes, perform PM grooming for #63,
  rerun the deterministic contracts, and capture a successful post-deployment
  smoke result. The current `empty_content` result is not a passing release
  gate.
- **Durable memory link:** `.agents/memory/production-postgres-parity.md`.

## Discovery gate

- [x] Searched the open GitHub list and current release scripts; no open issue
  owns this production-specific regression boundary.
- [x] GitHub issue: [#63](https://github.com/cfornesa/augment-humankind-react-node/issues/63).

## Constraints

- No production writes, secrets, raw content dumps, or new monitoring vendor.

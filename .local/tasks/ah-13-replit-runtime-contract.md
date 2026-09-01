# AH-13 / GitHub #51 — Replit runtime contract

## Goal

Define and locally verify the Replit-compatible runtime contract for the
React/Node rewrite using Replit with PostgreSQL as the approved architecture.
The contract must give engineers a concrete boundary for the PostgreSQL,
portable-runtime, migration, secrets, storage, job, and security work that
follows.

## Acceptance criteria

- [ ] The record names Replit with PostgreSQL as the fixed target and documents
  the initial Node/Express process model, deployment-provided port, public
  interface, React build output, health endpoint, and environment separation.
- [ ] The record names every required secret by name only, states that values
  come from Replit's secret store, and proves no secret value is committed,
  logged, bundled, or copied into fixtures.
- [ ] The record defines the durable-data boundary: PostgreSQL is authoritative
  for application data; required media/artifacts do not depend on the published
  filesystem; exact MySQL-to-PostgreSQL mapping remains #52/#54 scope.
- [ ] The record defines the scheduled-job boundary: authenticated,
  idempotent, observable job endpoints with a Replit scheduling mechanism to
  be verified at deployment time; job implementation remains #53 scope.
- [ ] The record defines same-origin and split-origin security assumptions for
  #53, including API origin, CORS, cookies, CSRF, OAuth callbacks, media, and
  downloads, without weakening the existing security model.
- [ ] The record defines the rollback boundary: application version rollback
  is separated from database migration rollback and data restore; rehearsal
  evidence remains #52 scope.
- [ ] Local verification runs the repository typecheck, API tests, web build,
  repository safety scan, discovery scan, and a disposable startup/health
  smoke without production credentials or shared-database writes.
- [ ] A redacted contract report links #52, #53, and #54, identifies later
  Replit deployment-only evidence, and records no unclassified gap.

## Out of scope

- PostgreSQL driver/query/schema implementation and migration compatibility —
  GitHub #54.
- MySQL-to-PostgreSQL content migration, parity rehearsal, rollback, and
  cutover checklist — GitHub #52.
- Portable runtime implementation, split-origin code, durable media/job
  implementation, and browser security verification — GitHub #53.
- Replit account-limit, deployment-log, restart, scheduler, and production
  rollback observations; these are later deployment evidence, not blockers to
  local implementation.
- Hostinger deployment; Hostinger hosts only the current PHP application and
  is not the rewrite target. Former GitHub #19 is closed as not planned.

## Evidence and pending items

- **Status:** ACTIVE — engineer implementation complete; awaiting QA.
- **Evidence so far:** Replit/PostgreSQL direction is explicitly approved by
  the project owner. Local Node/React health, build, test, safety, discovery,
  and startup checks exist in the repository.
- **Completed engineering evidence:** Added
  `docs/replit-deployment-contract.md`; `npm run release:verify` passed all
  six local checks (typecheck, API tests, web build, repository safety,
  discovery inventory, and disposable development startup/health smoke).
  The release report now identifies published Replit deployment as later
  external evidence and contains no Hostinger deployment gate.
- **Pending verification:** QA must verify every criterion and the relevant
  full suite. Account-specific deployment observations remain a later
  deployment gate.
- **Next action:** QA verifies the contract and local evidence, then the
  orchestrator reconciles and closes #51 if QA passes.
- **Durable memory link:** `.agents/memory/hosting-target-and-data-portability.md`.

## Discovery gate

- [x] Searched `_docs/tasks.md`, `.local/tasks/`, and existing GitHub issues;
  #51 is the single record for this runtime-contract work.
- [x] Existing downstream issues #52, #53, and #54 were reused; no duplicate
  or new follow-up issue was created.
- [x] Hostinger #19 was removed from the rewrite backlog and closed as not
  planned; its historical context is in durable memory.

## Constraints

- Active implementation boundaries are `apps/web/`, `apps/api/`, approved
  scripts, and the linked documentation/report files.
- Do not touch `legacy/` or the shared production MySQL database.
- Use disposable PostgreSQL/local test targets for destructive, migration, and
  rollback verification.
- Do not expose secrets or add external vendors. The PostgreSQL dependency
  decision is tracked in #54 and may be implemented there under the approved
  Replit direction.

# Local-First React/Node CMS Rewrite Plan

This repository is a local rewrite laboratory based on the former PHP/MySQL
application in `legacy/`. The objective is a secure React application in
`apps/web/` with a Node.js backend in `apps/api/`, using MySQL end-to-end and
targeting Hostinger Cloud Startup after separate deployment approval.

## Product direction

Preserve the legacy application's user-facing content and behavior while
redesigning its internal implementation. Core parity comes first: public
pages and URLs, identity, CMS editing, media, blog/publishing, then artwork,
collections, immersive surfaces, and AI boundaries.

## Discovery gates

1. Reconcile this task map and inventory the legacy application.
2. Build and review the preserve/redesign/defer/retire crosswalk.
3. Isolate development and test databases from the copied live `.env` target.
4. Verify account-specific Hostinger capabilities and database limits.
5. Approve the React/Node/MySQL/auth/media/test architecture.

No dependency installation, schema change, OAuth configuration, public API
contract, database import, deployment, or domain cutover occurs before its
applicable gate is approved. GitHub issue reconciliation is now required once
authenticated repository access is valid.

## Delivery sequence

Use `_docs/tasks.md` as the canonical task map and retain the PM -> engineer ->
QA workflow in `_docs/process.md`. Each vertical slice must pass migration,
API, browser, accessibility, security, and failure-path checks appropriate to
its scope. The local secure MVP is the first release target; Hostinger remains
a later phase, while GitHub backlog reconciliation is active now.

See `docs/legacy-inventory.md`, `docs/behavior-crosswalk.md`,
`docs/database-migration.md`, `docs/architecture-gate.md`, and
`docs/acceptance-matrix.md` for the current discovery records.

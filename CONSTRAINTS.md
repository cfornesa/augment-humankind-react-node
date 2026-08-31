# Rewrite constraints

CONSTRAINT: The legacy snapshot remains read-only reference material. Do not
modify its implementation or treat its deployment files as rewrite
configuration. The live PHP production MySQL database is the authoritative
parity source and may be inspected read-only using its existing credentials;
credentials must remain in ignored environment/configuration storage and never
in source or logs.
SCOPE: React, Node, database, migration, test, and deployment work.
SET: 2026-08-29

CONSTRAINT: The rewrite must implement the complete database capability set of
the current PHP application; no database-backed feature may be omitted merely
because it is difficult to reconcile. Production inspection is read-only.
Automated tests, fixture cleanup, imports, migrations, schema changes, and
destructive operations must use an isolated target or receive separate
explicit approval with a verified backup.
SCOPE: Database access, parity, migrations, tests, and release safety.
SET: 2026-08-29

CONSTRAINT: Hostinger is the requested deployment target, but its exact plan
capabilities are unverified.
SCOPE: Runtime, process model, TLS, secret storage, database, proxy, and vendor
decisions.
SET: 2026-08-29

CONSTRAINT: No public URL, database schema, OAuth provider, public API
contract, or external vendor is irreversible until explicitly reviewed.
SCOPE: Architecture and implementation decisions.
SET: 2026-08-29

CONSTRAINT: The phrase “GitHub issues” means actual issues in this repository's
GitHub Issues tab. Local markdown roadmaps are staging material and must be
reconciled with issue URLs. Issue creation is authorized for backlog
reconciliation when authenticated repository access is valid.
SCOPE: Repository publication, backlog sessions, task tracking, and release
workflow.
SET: 2026-08-29

CONSTRAINT: Browser camera and microphone capture must be explicit, local by
default, privacy-explained, and recoverable when unavailable.
SCOPE: Frontend runtime, API design, exports, testing, and deployment.
SET: 2026-08-29

CONSTRAINT: Accessibility is a release requirement, including semantic HTML,
keyboard operation, visible focus, contrast, reduced motion, and status
announcements.
SCOPE: All user-facing surfaces.
SET: 2026-08-29

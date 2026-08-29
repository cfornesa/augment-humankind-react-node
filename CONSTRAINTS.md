# Rewrite constraints

CONSTRAINT: The legacy snapshot is read-only reference material. Do not modify
its implementation, use its credentials, connect to its live database, or
treat its deployment files as rewrite configuration.
SCOPE: React, Node, database, migration, test, and deployment work.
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

CONSTRAINT: The phrase “GitHub issues” means actual issues in the new
repository's GitHub Issues tab. Local markdown roadmaps are staging material
only and do not satisfy issue creation or issue linkage.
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

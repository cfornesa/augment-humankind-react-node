# Local Secure MVP Scope

This defines the first implementation target after the architecture and
database gates. It is a secure, locally verifiable vertical slice—not a
production release and not a complete parity claim.

## Must work in the first MVP

- React application shell with accessible navigation and loading/error states.
- Node API with health/config boundaries that never expose secrets.
- Explicit shared-MySQL runtime configuration so PHP and React/Node can serve
  the same backend during coexistence; the database remains authoritative for
  complete parity.
- A typed `mysql2` connection boundary that recognizes the existing PHP
  `DB_*` variables and performs an explicit, non-mutating `SELECT 1` health
  probe when configured.
- Complete implementation coverage of all current database-backed functions;
  feature deferral is sequencing only, not a parity exception.
- Site settings, navigation, public pages, canonical URLs, and approved
  permanent redirects.
- Read-only site/page/navigation API behavior needed by the shell.
- Empty-database fallback that renders safely without site-specific code.
- Route, API, migration, accessibility, and security tests for this slice.
- Reproducible setup and teardown instructions that use explicit credentials
  and reserve destructive tests for a disposable database.

## Remaining provider/runtime work

The local rewrite now includes database-backed CMS writes, media management,
blog publishing, comments, feeds, artwork, versions, exhibits, collections,
exports, and protected admin editing. Remaining parity slices are the
provider- and runtime-dependent boundaries: SMTP, reCAPTCHA, provider-specific
token refresh/syndication, camera/audio immersive behavior, and CDN-backed
runtime assets. OAuth callbacks and an opt-in AI provider boundary are now
implemented locally, with external credentials remaining environment-only.

Those boundaries are sequenced after the local core but are not parity
exceptions. Deterministic local doubles and truthful disabled states remain
required until their external contracts are explicitly configured.

## Explicit non-goals

- No Hostinger deployment or domain cutover.
- GitHub issue creation and backlog reconciliation are required project
  workflow steps; deployment and domain cutover remain out of scope.
- No unapproved schema changes or destructive operations against shared data;
  automated mutation tests and resettable migration checks use a separate
  disposable test target.
- No irreversible public URL or API redesign.
- No real provider credentials in local fixtures or tests.
- No camera or microphone access without explicit user permission.

## Exit criteria

The MVP is ready for the next vertical slice when the acceptance matrix shows
the public shell and read-only content path passing in the isolated test
database, the route/behavior records have no unexplained mismatch, and the
security model has no open critical control. This does not authorize
deployment; deployment remains a separate gate.

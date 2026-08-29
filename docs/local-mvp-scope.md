# Local Secure MVP Scope

This defines the first implementation target after the architecture and
database gates. It is a secure, locally verifiable vertical slice—not a
production release and not a complete parity claim.

## Must work in the first MVP

- React application shell with accessible navigation and loading/error states.
- Node API with health/config boundaries that never expose secrets.
- Isolated MySQL development and disposable test databases.
- Site settings, navigation, public pages, canonical URLs, and approved
  permanent redirects.
- Read-only site/page/navigation API behavior needed by the shell.
- Empty-database fallback that renders safely without site-specific code.
- Route, API, migration, accessibility, and security tests for this slice.
- Reproducible local setup and teardown instructions that cannot target the
  copied live `.env`.

## Represented but deferred

The rewrite must preserve the inventory and data mappings for authentication,
profiles, CMS writes, media management, blog publishing, comments, feeds,
artwork, versions, exhibits, collections, immersive behavior, AI, and
syndication. Their full implementation is deferred until the core shell and
database boundaries are proven.

Real OAuth, SMTP, reCAPTCHA, AI vendors, syndication providers, and CDN-backed
runtime assets are not required for the first local slice. Deterministic local
doubles and truthful disabled states are required where the shell needs to
represent them.

## Explicit non-goals

- No Hostinger deployment or domain cutover.
- No public GitHub publication or issue creation.
- No production database writes or migration.
- No irreversible public URL or API redesign.
- No real provider credentials in local fixtures or tests.
- No camera or microphone access without explicit user permission.

## Exit criteria

The MVP is ready for the next vertical slice when the acceptance matrix shows
the public shell and read-only content path passing in the isolated test
database, the route/behavior records have no unexplained mismatch, and the
security model has no open critical control. This does not authorize
deployment; deployment remains a separate gate.

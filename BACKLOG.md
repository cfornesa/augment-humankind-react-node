# Rewrite backlog

This is the rewrite work register. GitHub issues are intentionally deferred
until the local secure MVP is ready. Actionable work also belongs in
`_docs/tasks.md` and follows the existing discovery gate.

## Active discovery

- [active] AH-02 Verify Hostinger runtime and database capabilities; public evidence is recorded, and `docs/pre-implementation-runbook.md` defines the account-specific hPanel evidence needed for Node/React/static builds, env vars, logs, restarts, MySQL import, and cron.
- [active] AH-03 Isolate rewrite development and disposable test databases; next action is separate approved credentials.
- [active] AH-04 Inventory legacy routes, roles, content, media, jobs, and tests; next action is completing `docs/route-matrix.md` and the column map.
- [active] AH-05 Classify behavior as preserve, redesign, defer, or retire; next action is human review of the crosswalk.
- [blocked] AH-06 Select the secure MVP architecture before adding dependencies; options and evidence are documented in `docs/architecture-options.md` and `docs/architecture-decision-brief.md`.

## Implementation planning

The first implementation target is the secure local boundary in
`docs/local-mvp-scope.md`.

- [ ] AH-07 Public shell, site settings, navigation, pages, and canonical URLs.
- [ ] AH-08 Authentication, sessions, profiles, admin authorization, and protected content.
- [ ] AH-09 CMS editing, drafts, system pages, navigation ordering, and media.
- [ ] AH-10 Blog, comments, feeds, search, scheduled publishing, and syndication.
- [ ] AH-11 Artwork, versions, AI boundaries, immersive surfaces, collections, and exports.
- [ ] AH-12 Migration reconciliation, parity verification, backup/restore, and release readiness.

No GitHub issue is linked because this repository is intentionally unpublished.
When publication is authorized, reconcile entries with GitHub issues.

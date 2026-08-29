# Rewrite backlog

This is the rewrite work register. GitHub issues are intentionally deferred
until the local secure MVP is ready. Actionable work also belongs in
`_docs/tasks.md` and follows the existing discovery gate.

## Active discovery

- [deferred] AH-02 Verify Hostinger runtime and database capabilities before eventual deployment; current known facts are recorded, and the remaining hPanel evidence is not a local-MVP blocker.
- [active] AH-03 Isolate rewrite development and disposable test databases; next action is to create a separate database target without reusing the PHP application's credentials.
- [active] AH-04 Inventory legacy routes, roles, content, media, jobs, and tests; next action is completing `docs/route-matrix.md` and the column map.
- [active] AH-05 Classify behavior as preserve, redesign, defer, or retire; next action is human review of the crosswalk.
- [completed] AH-06 Select the secure MVP architecture before adding dependencies; React/Vite + TypeScript, Express/Node + TypeScript, MySQL, same-origin intent, secure server-side sessions, and deterministic local doubles are approved and recorded in `DECISIONS.md` and `docs/dependencies.md`.

## Implementation planning

The first implementation target is the secure local boundary in
`docs/local-mvp-scope.md`. Hostinger deployment and the copied PHP database
remain outside this implementation phase.

- [completed] AH-06a Scaffold the approved local web/API workspace without a
  database connection; add health checks, configuration boundaries, and
  dependency-free verification. `npm install`, `npm run build`,
  `npm run typecheck`, `npm run test`, and a local `npm run dev` smoke test
  pass.

- [completed] AH-06b Prepare the issue-ready implementation roadmap; source
  definitions are in `docs/github-issues.md` and can be published to GitHub
  after explicit authorization.

- [active] AH-06c Establish local configuration and logging boundaries before
  database-backed or public-shell implementation; see
  `docs/github-issues.md` for acceptance criteria.

- [ ] AH-07 Public shell, site settings, navigation, pages, and canonical URLs.
- [ ] AH-08 Authentication, sessions, profiles, admin authorization, and protected content.
- [ ] AH-09 CMS editing, drafts, system pages, navigation ordering, and media.
- [ ] AH-10 Blog, comments, feeds, search, scheduled publishing, and syndication.
- [ ] AH-11 Artwork, versions, AI boundaries, immersive surfaces, collections, and exports.
- [ ] AH-12 Migration reconciliation, parity verification, backup/restore, and release readiness.

No GitHub issue is linked because this repository is intentionally unpublished.
When publication is authorized, reconcile entries with GitHub issues.

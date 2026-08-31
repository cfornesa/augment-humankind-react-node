# Discovery and Release Acceptance Matrix

| Area | Required evidence before local secure MVP | Gate |
|---|---|---|
| Scope | Inventory and crosswalk reviewed; no core capability unclassified | Discovery |
| Database | Isolated dev/test targets; controlled import; counts, relationships, media, timestamps, slugs, redirects, users, provenance verified | Migration |
| Routes | Public route/status/redirect matrix passes; no route removed without approval | Compatibility |
| API | Anonymous, authorized, wrong-owner, validation failure, rate-limit, provider failure, and success paths tested | API |
| Auth | Secure cookies, CSRF, session invalidation, OAuth callback boundaries, and admin authorization verified | Security |
| CMS | Pages, drafts, system protections, navigation ordering, media upload and delivery verified | Core parity |
| Publishing | Blog, categories, comments, feeds, search, scheduled jobs, and manual syndication verified | Core parity |
| Artwork | Versions, ordering, exhibits, collections, exports, AI provenance and failures verified | Extended parity |
| Browser | Visible checks for routing, editing, media, camera/audio permissions, immersive fallback, accessibility, reduced motion | Browser |
| Secrets | `.env` ignored, untracked, absent from bundles/artifacts/archive procedures | Security |
| Hosting | hPanel runtime, database, backups, env vars, logs, restart, scheduler, and limits confirmed | Deployment readiness |
| Publication | Actionable backlog reconciled to actual GitHub issues with valid links and CI visibility | Release |

Hostinger deployment, domain reuse, and production migration require a later
explicit approval even if all local acceptance rows pass.

The detailed layer-by-layer verification plan is in
`docs/testing-strategy.md`.

The threat model and security release criteria are in
`docs/security-model.md`.

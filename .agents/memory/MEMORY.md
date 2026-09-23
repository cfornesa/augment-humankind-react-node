# Augment Humankind Rewrite Memory

This is the authoritative durable-memory index for the React/Node rewrite.

## Adapted lessons

- legacy-product-contracts.md
- security-and-secrets.md
- authentication-and-api-boundaries.md
- media-and-runtime-lifecycle.md
- accessibility-and-browser-evidence.md
- deterministic-rendering.md
- migration-and-deployment.md
- content-and-data-integrity.md
- ai-and-provider-failures.md
- [Agentic authoring](ai-and-provider-failures.md) — plan → preview → approve, with proposal/base-version binding and scoped layer semantics.
- collaboration-and-verification.md
- theme-runtime-boundary.md
- hosting-target-and-data-portability.md
- [Replit import discipline](replit-import-and-architecture.md) — stage remote non-legacy source and preserve local runtime hardening during reconciliation.
- production-postgres-parity.md
- parity-completeness-boundary.md
- [Local rewrite runtime environment](local-runtime-environment.md) — the
  documented dev launcher must load the intended non-production `.env` so CMS
  data availability is verified instead of silently rendering an error shell.
- [Public detail loading boundary](public-detail-loading-boundary.md) —
  optional comments/runtime resources must not reject primary detail content;
  PHP detail pages require thumbnail, excerpt, action, version, and safe-runtime
  parity evidence.
- [Published artifact synchronization](published-artifact-sync.md) — GitHub
  `main`, Replit’s fetched workspace, the published artifact, and the custom
  domain require separate evidence; source/test parity is not live parity.
  After a non-empty implementation push to `main`, pause only for the user's
  manual republish confirmation; implementation authorization is already
  implied by the active goal, and an empty commit is never required.
- [Full-stack parity boundary](parity-completeness-boundary.md) — “Parity” means
  both PHP capability preservation in React/Node and close PHP visual/
  interaction intent, each requiring its own browser evidence.
- [Multi-service stage provenance](multi-service-stage-provenance.md) — a diff
  the verifying session did not write is untrusted; missing provenance or an
  unrecorded service/model substitution blocks the issue; canonical routing
  lives in `DISPATCH.md` and `.agents/skills/_shared/HANDOFF-CONTRACT.md`.
- [User-directed parity adaptations](user-directed-parity-adaptations.md) —
  preserve useful React gallery enhancements while enforcing the owner’s
  stage-first controls, bounded cards, theme semantics, artwork-only embed
  composition, and inner-canvas runtime readiness. Portfolio cards reserve one
  thumbnail geometry with a neutral text-free placeholder and token-styled
  links (#84); the ordinary piece page has one Embed action and no Share or
  outer download control per the PHP source contract (#85). The anonymous
  account menu adapts PHP's create-account choice into the single sign-in
  surface because the approved baseline has no public registration route (#83,
  see authentication-and-api-boundaries.md).
- [Express route registration order](express-route-registration-order.md) —
  a literal path registered after a `:param` sibling under the same prefix in
  `apps/api/src/app.ts` gets silently shadowed; an unexpected 4xx on such a
  route may be a routing bug, not the handler's own validation.
- [Browser-automation sandboxed-iframe limitation](browser-automation-sandboxed-iframe-limitation.md) —
  this session's Browser-pane tool can fail to load a cross-origin script
  inside a sandboxed `srcDoc` iframe targeting `localhost`, producing a
  render-failure false negative unrelated to the app; cross-check a
  contradicting render FAIL with a second browser engine before filing it.
- [Piece runtime origin boundary](piece-runtime-origin-boundary.md) — the
  regular stored-piece runtime has a scoped owner-approved same-origin sandbox
  exception for PHP camera/gesture parity; theme and other untrusted runtimes
  remain opaque.

Current decision: Replit with PostgreSQL is the approved primary architecture.
Account-specific Replit deployment evidence is a later release-verification
gate, not a blocker to local implementation. Hostinger hosts only the current
PHP application and is not the rewrite deployment target; former issue #19 is
closed as not planned and must not reappear as rewrite work.

PHP/MySQL/Replit/Django implementation details are historical unless explicitly
reviewed as a product contract or migration requirement. Pending work belongs
in _docs/tasks.md; memory contains only durable lessons and constraints.

Other unlinked topic files currently present in this directory came from a
different project and are not rewrite guidance. Preserve them until the owner
chooses whether to remove them; agents must follow only this index and its
adapted topic files for this repository.

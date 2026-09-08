---
name: express-route-registration-order
description: Express matches routes in registration order; a specific literal path registered after a parameterized sibling gets silently shadowed.
metadata:
  type: project
---

`apps/api/src/app.ts` registers dozens of routes under shared prefixes (e.g.
`/api/admin/pieces/*`). Express matches GET/POST handlers in the order they
are registered, not by specificity. A literal path like
`/api/admin/pieces/templates` registered **after** a parameterized sibling
like `/api/admin/pieces/:id` never runs — the `:id` handler captures
`id="templates"` first (`Number("templates")` → `NaN` → a validation error
that looks like a real 4xx, not a routing bug).

**Why:** found live in issue #56 — the starter-template selector was
completely unreachable because its `GET /api/admin/pieces/templates` route
was registered after `GET /api/admin/pieces/:id`, which shadowed it. The
symptom (422 `invalid_piece_id`) gave no hint it was a route-ordering issue;
it looked like a validation bug in the templates endpoint itself.

**How to apply:** when adding a new literal-path route under an existing
`:param`-based prefix in `apps/api/src/app.ts`, register it **before** the
parameterized sibling, or verify via a quick anonymous request that the
literal path actually reaches its own handler rather than the param one. When
QA-ing an endpoint under a `:param` prefix that returns an unexpected 4xx,
check route registration order before assuming the handler's own validation
logic is at fault.

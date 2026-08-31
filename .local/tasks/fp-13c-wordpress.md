# FP-13c / GitHub #45 — WordPress syndication adapters

Status: implementation and QA complete; GitHub reconciliation pending connector
availability.

## Scope

Adapt the legacy WordPress.com and self-hosted WordPress publish contracts
behind the shared human-initiated syndication lifecycle. Provider calls remain
mocked in local verification and are never implicit from post save or cron.

## Engineer and QA evidence

- WordPress.com uses the bearer-authenticated `/me/sites` discovery path when
  legacy-compatible `blogId` metadata is absent, then publishes to the resolved
  site endpoint.
- Self-hosted WordPress uses Basic authentication, uploads confirmed featured
  media before the post, and preserves the legacy best-effort media fallback.
- Both variants validate HTTP(S) configuration, require credentials, validate
  returned external identifiers/URLs, bound retries and timeouts, classify
  authorization/rate-limit/provider failures, and return actual attempt counts.
- `npm test --workspace @augment-humankind/api -- --run tests/provider-plans.test.ts`:
  13 passed.
- `npm test` with local-listener permission: 163 passed, 7 skipped.
- `npm run typecheck`: passed.
- `npm run build`: passed.

No live provider requests or shared/live database writes were used.

# FP-13d / GitHub #40 — Blogger syndication adapter

Status: implementation and QA complete; GitHub reconciliation pending connector
availability.

## Scope and evidence

The Node adapter matches the legacy Blogger contract: bearer-authenticated
publishing to the configured Blogger blog, HTML featured-image preservation,
strict blog/token configuration, bounded retry and timeout handling, validated
external identifiers/URLs, and truthful authorization/rate-limit/provider
failures. Token refresh is handled by the shared encrypted OAuth lifecycle.

Verification:

- `npm test --workspace @augment-humankind/api -- --run tests/provider-plans.test.ts`:
  13 passed, including Blogger success, featured image, auth, validation,
  rate-limit, provider-error, timeout, and retry behavior.
- Repository API suite: 163 passed, 7 skipped with local-listener permission.
- `npm run typecheck`: passed.
- `npm run build`: passed.

Publishing remains explicit and is not invoked by post save or cron. No live
provider requests or shared/live database writes were used.

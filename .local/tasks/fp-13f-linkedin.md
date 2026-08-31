# FP-13f / GitHub #46 — LinkedIn syndication adapter

Status: implementation and QA complete; GitHub reconciliation pending connector
availability.

## Scope and evidence

The Node adapter matches the legacy LinkedIn REST Posts lifecycle: it builds a
person-authored article post with canonical source metadata, optionally
registers/uploads a featured image, applies the configured API version, and
extracts the provider post URN from response headers. It validates identity and
URLs, bounds retries/timeouts, classifies auth/rate-limit/provider failures,
and does not publish implicitly.

Verification:

- Provider contract suite: 15 passed, including article/media payloads,
  response ID handling, auth, rate-limit, transient retry, invalid
  configuration, and timeout behavior.
- `npm run typecheck`: passed.
- Prior repository API suite: 163 passed, 7 skipped with local-listener
  permission; frontend build passed.

No live provider requests or shared/live database writes were used.

# FP-13e / GitHub #43 — Substack syndication adapter

Status: implementation and QA complete; GitHub reconciliation pending connector
availability.

## Scope and evidence

The Node adapter preserves the legacy Substack lifecycle: authenticated profile
lookup, publication draft creation, prepublish validation, and explicit
no-send publish. It converts bounded HTML into the provider document shape,
normalizes the stored session cookie/host, validates returned external URLs,
and classifies auth, rate-limit, provider, retry, and timeout outcomes.

Verification:

- Provider contract suite: 14 passed, including the four-step lifecycle,
  payload shape, missing configuration, invalid URL, auth, rate-limit, retry,
  and timeout behavior.
- Repository API suite: 163 passed, 7 skipped with local-listener permission.
- `npm run typecheck`: passed.
- `npm run build`: passed.

Publishing remains explicitly admin-triggered; no live provider requests or
shared/live database writes were used.

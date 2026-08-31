# FP-13b / GitHub #44 — Bluesky syndication adapter

Status: implementation and QA complete; GitHub reconciliation pending connector
availability.

## Scope and evidence

The Node adapter matches the legacy Bluesky flow: create a session with the
configured handle/app password, optionally fetch and upload a featured image,
create an external-link post with canonical URL facet/card metadata, and return
the provider URI plus profile URL. It bounds retries/timeouts, validates
configuration and canonical URLs, classifies auth/rate-limit/provider failures,
and preserves best-effort thumbnail fallback. App passwords do not participate
in OAuth refresh.

Verification:

- Provider contract suite: 13 passed, including the mocked session, blob upload,
  record creation, canonical facet, validation, and failure paths.
- Repository API suite: 163 passed, 7 skipped with local-listener permission.
- `npm run typecheck`: passed.
- `npm run build`: passed.

Publishing remains explicitly admin-triggered; no live provider requests or
shared/live database writes were used.

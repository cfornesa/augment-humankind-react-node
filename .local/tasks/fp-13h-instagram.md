# FP-13h / GitHub #39 — Instagram syndication handoff

Status: handed off / dependency-boundary.

The local implementation represents the Instagram publishing boundary with
validated configuration, bounded payloads, an authenticated admin-triggered
publish action, truthful provider failure handling, and mocked contract
coverage. Successful results persist external identifiers and URLs; repeated
successful requests return the stored result idempotently, while failed
requests remain explicitly retryable. Publishing is not a side effect of
saving a post or running scheduled jobs.

Remaining work is intentionally external or dependent: complete FP-13a/#37's
common OAuth, refresh, revocation, and diagnostics lifecycle; obtain approved
Instagram application configuration; and run authenticated provider acceptance
without enabling unintended live egress. No provider calls or shared/live
database writes were used in local verification.

GitHub issue #39 remains open pending those dependency and provider-evidence
gates.

The shared publish-route regression passed in the full API suite (172 passed,
7 skipped), including the no-second-provider-call idempotence case.

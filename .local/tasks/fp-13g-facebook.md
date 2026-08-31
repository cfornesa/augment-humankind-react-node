# FP-13g / GitHub #38 — Facebook syndication handoff

Status: handed off / dependency-boundary.

The local implementation represents the Facebook publishing boundary with
validated configuration, bounded payloads, explicit admin-triggered action,
truthful provider failure handling, and mocked contract coverage. Publishing
is not a side effect of saving a post or running scheduled jobs.

Remaining work is intentionally external or dependent: complete FP-13a/#37's
common OAuth, refresh, revocation, and diagnostics lifecycle; obtain approved
Facebook application configuration; and run authenticated provider acceptance
without enabling unintended live egress. No provider calls or shared/live
database writes were used in local verification.

GitHub issue #38 remains open pending those dependency and provider-evidence
gates.

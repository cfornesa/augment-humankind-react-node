# FP-13a / GitHub #37 — common platform OAuth handoff

Status: handed off / provider-boundary; local provider-registry increment complete.

Local coverage includes signed and expiring OAuth state, replay protection,
authorization URL construction, token exchange, profile normalization,
refresh/revocation helpers, encrypted OAuth application and connection-token
storage, diagnostics, bounded failures, and audit records. The shared provider
registry/configuration now includes WordPress.com, Blogger, LinkedIn, and
Instagram in addition to the identity providers, with provider-specific
authorization/token/profile endpoints and truthful unsupported operations.
Secret values are never returned by inventory, diagnostics, or operation
responses. Local tests use mocks and do not call external providers or write
shared/live data.

The remaining boundary is provider-specific platform OAuth support and
verification for the syndication adapters, approved redirect/application
configuration, and authenticated remote callback testing. Unsupported
provider operations fail explicitly rather than claiming success.

Focused OAuth/config tests (16), full API tests (171 passed / 7 skipped),
typecheck, production build, and repository safety verification pass. GitHub
issue #37 remains open pending provider and deployment gates.

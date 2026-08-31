# FP-13a / GitHub #37 — common platform OAuth handoff

Status: complete for the issue's provider-neutral lifecycle boundary; live
provider configuration remains explicitly out of scope.

Local coverage includes signed and expiring OAuth state, replay protection,
authorization URL construction, token exchange, profile normalization,
refresh/revocation helpers, encrypted OAuth application and connection-token
storage, diagnostics, bounded failures, and audit records. The shared provider
registry/configuration now includes WordPress.com, Blogger, LinkedIn, and
Instagram in addition to the identity providers, with provider-specific
authorization/token/profile endpoints and truthful unsupported operations.
Secret values are never returned by inventory, diagnostics, or operation
responses. The authenticated admin platform callback now uses its own signed
redirect path, encrypts access/refresh tokens before persistence, stores only
non-secret profile metadata, upserts duplicate connections safely, records an
audit event, and does not create an application login session. Local tests use
mocks and do not call external providers or write shared/live data. The React
admin now exposes explicit connect controls for supported OAuth providers and
reports callback success/failure without exposing credentials.
OAuth start and callback also resolve encrypted application credentials from
the local platform application store when environment credentials are absent,
while preserving environment precedence.

The remaining boundary is provider-specific platform OAuth support and
verification for the syndication adapters, approved redirect/application
configuration, and authenticated remote callback testing. Unsupported
provider operations fail explicitly rather than claiming success.

Focused OAuth/config tests (16), callback/API regression tests (86 passed),
full API tests (173 passed / 7 skipped), typecheck, production build, and
repository safety verification pass. GitHub
QA PASS was posted to GitHub, issue #37 was closed as COMPLETED, and closure
was verified remotely. Provider/deployment gates remain separate work.

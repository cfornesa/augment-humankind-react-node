# FP-13a / GitHub #37 — common platform OAuth handoff

Status: handed off / provider-boundary.

Local coverage includes signed and expiring OAuth state, replay protection,
authorization URL construction, token exchange, profile normalization,
refresh/revocation helpers, encrypted OAuth application and connection-token
storage, diagnostics, bounded failures, and audit records. Secret values are
never returned by inventory, diagnostics, or operation responses. Local tests
use mocks and do not call external providers or write shared/live data.

The remaining boundary is provider-specific platform OAuth support and
verification for the syndication adapters, approved redirect/application
configuration, and authenticated remote callback testing. Unsupported
provider operations fail explicitly rather than claiming success.

GitHub issue #37 remains open pending those provider and deployment gates.

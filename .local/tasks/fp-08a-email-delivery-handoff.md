# FP-08a / GitHub #29 — provider email delivery handoff

Status: complete for the issue's local SMTP delivery boundary; provider
credentials in Git remain explicitly out of scope.

The rewrite includes a dependency-free SMTP client with sanitized headers,
optional AUTH LOGIN, TLS configuration, bounded timeouts, and truthful errors
when a provider rejects a message. Magic-link and managed contact-form
delivery use the configured sender; production startup rejects absent or
insecure SMTP configuration.

Local SMTP acceptance, rejection, transient retry, and fail-closed delivery
tests pass, as does the full API suite. Real provider credentials,
provider-specific delivery acceptance, and deployment/browser evidence remain
account-specific verification work. No provider credential or production
message was used in this local run. QA PASS was posted to GitHub, issue #29
was closed as COMPLETED, and closure was verified remotely.

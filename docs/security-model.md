# Rewrite Security Model

Status: pre-implementation requirements. This model is framework-neutral and
does not select a security package or hosting configuration.

## Assets to protect

- Legacy and rewrite database credentials, session/signing secrets, OAuth
  secrets, AI keys, SMTP credentials, and encrypted token material.
- User identities, email addresses, profiles, drafts, comments, media blobs,
  artwork code, version history, and provenance.
- Admin capabilities, feature-flag controls, site settings, public URLs, and
  redirect history.
- Provider tokens and content sent to AI, reCAPTCHA, SMTP, OAuth, and
  syndication services.

## Trust boundaries

1. Browser to same-origin React/API boundary.
2. Node API to isolated MySQL database.
3. Node server to approved external providers.
4. Admin/operator to privileged CMS actions.
5. Local development/test environment to copied legacy reference.
6. Hostinger hPanel secret, process, log, backup, and database controls.

The copied target `.env` is outside the trusted development boundary because
it may address the live PHP database. It must never be loaded by the rewrite.

## Required controls

| Threat | Required control | Verification |
|---|---|---|
| Live DB writes from local work | Separate database names/credentials and startup guardrails | Negative connection test and environment audit |
| Credential leakage | Ignore env files; server-only secrets; redacted logs/artifacts | Git, bundle, archive, and log scans |
| Session theft/CSRF | Secure HttpOnly cookies, SameSite policy, TLS, CSRF protection, rotation/invalidation | Browser/API negative tests |
| Account takeover | OAuth state/redirect validation, allowlists, hashed single-use magic links, rate limits | Auth failure matrix |
| Broken authorization | Server-side role/ownership checks on every protected action | Anonymous, wrong-owner, and admin denial tests |
| Stored XSS/injected media | Validate/sanitize content and inspect uploaded file kind/content | Malicious fixture tests and browser review |
| Resource exhaustion | Bounded payloads/uploads, media size limits, timeouts, rate limits, query pagination | Limit and failure tests |
| Data loss | Idempotent migrations, backups, restore rehearsal, provenance, soft-delete rules | Migration/restore evidence |
| Provider compromise/failure | Minimal scopes, encrypted tokens, mocked providers, truthful failures, no automatic syndication | Provider failure tests and audit logs |
| Public URL breakage | Preserve routes/redirects and require approval before removal | Route matrix and redirect tests |
| Camera/audio privacy loss | Explicit permission, local default, visible state, recoverable denial | Visible browser permission checks |

## MVP security boundary

The first local MVP should use isolated databases, local test identities,
deterministic provider doubles, no real OAuth credentials, no real AI keys,
and no real syndication. Real external services enter only through separate
approved tasks with documented data exposure and cleanup procedures.

## Hostinger questions

Before deployment approval, verify secret storage visibility, TLS enforcement,
runtime process isolation, log retention/redaction, backup access, database
network exposure, upload limits, and restart behavior in hPanel. Public
documentation cannot prove these account-specific controls.

## Security release gate

No secure-MVP claim is valid until the testing strategy passes the controls in
this document and evidence shows that no secret, live connection, unbounded
upload, unauthorized mutation, or misleading provider failure path remains.

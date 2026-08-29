# Legacy External Integrations Inventory

This is a rewrite planning inventory, not an authorization to install,
configure, or call any provider. Every external integration requires a fresh
dependency/security review before it enters the MVP.

## Authentication providers

| Provider | Legacy use | Data boundary | Rewrite status |
|---|---|---|---|
| GitHub | Member/admin OAuth | Browser redirect, token exchange, profile/email lookup | Review; no credentials copied |
| Google | Member/admin OAuth | Browser redirect, token exchange, OpenID profile lookup | Review; no credentials copied |
| Microsoft | Member/admin OAuth | Browser redirect, token exchange, OIDC profile lookup | Review; no credentials copied |
| Facebook | Member/admin OAuth | Browser redirect, token exchange, profile lookup; email may be absent | Review; no credentials copied |
| Email/SMTP | Member/admin magic link | Email address sent through configured SMTP; token stored hashed locally | Review; local fake mail required for tests |

OAuth state, callback URLs, allowlists, session cookies, token invalidation,
rate limits, audit records, and account enumeration protections are part of the
contract. Provider configuration is an explicit OAuth approval gate.

## Contact and messaging

- SMTP delivers contact submissions and magic links; submissions are not
  stored by the contact form.
- Google reCAPTCHA v3 receives browser interaction metadata and a verification
  token for contact-form protection.
- Newsletter signups are stored locally and do not send mail by default.

The rewrite MVP should provide deterministic local test doubles for email and
reCAPTCHA before any real service configuration is considered.

## AI providers

The legacy application supports profiles for OpenRouter, DeepSeek, Mistral,
Google Gemini, OpenCode Zen, and OpenCode Go. Prompts/system instructions and
the selected engine are sent to the chosen provider; keys are encrypted in
the legacy database. AI generation/refinement, alt text, theme generation,
and editor helpers must remain opt-in and auditable.

AI is not required for the first public-shell slice. A local deterministic
fake provider should cover failure, rate-limit, timeout, malformed-response,
and provenance tests before a real provider is approved.

## Syndication providers

The legacy adapters cover Bluesky, WordPress.com, self-hosted WordPress,
Blogger, Substack, LinkedIn, Facebook, and Instagram. Syndication is always
human-initiated; post content, canonical URLs, images, credentials/tokens,
and provider metadata may leave the site only after an explicit action.

Use mocked responses in local tests. Do not import live provider tokens into
the rewrite development database.

## Browser/runtime dependencies

Legacy piece rendering references pinned P5.js, C2.js, Three.js, GLTFLoader,
BufferGeometryUtils, and A-Frame runtime assets, with DeviceOrientationControls
self-hosted. The rewrite must decide whether these remain CDN-backed,
repo-vendored, or deferred; this is separate from the core React shell.

## MVP boundary

The first local MVP can preserve the data model and compatibility contracts
while deferring real OAuth, reCAPTCHA, AI, syndication, and CDN runtime calls.
That deferral must not erase their routes or migration mappings; it must
produce truthful disabled/unconfigured behavior and a documented follow-up
test plan.

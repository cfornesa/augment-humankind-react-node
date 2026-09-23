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
2. Node API to the explicitly configured shared MySQL database used by the
   PHP application during coexistence.
3. Node server to approved external providers.
4. Admin/operator to privileged CMS actions.
5. Local development/test environment to the read-only legacy code reference,
   shared database, and disposable test database.
6. Hostinger hPanel secret, process, log, backup, and database controls.

The shared database target is an explicit runtime boundary: both PHP and
React/Node may connect to it during coexistence. Credentials remain outside
source control and automated destructive tests use a disposable database.
Pool sizing must account for every concurrently running Node process plus the
PHP application's connection usage.

## Required controls

| Threat | Required control | Verification |
|---|---|---|
| Unplanned shared-DB writes | Explicit runtime target, operator authorization, and disposable test target | Environment audit and targeted integration verification |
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

The React public shell also validates database-backed CTA and navigation URLs
at render time, allowing only HTTP(S) destinations and adding `noopener` to
new-tab links. This is defense in depth alongside server-side validation of
admin-managed navigation values.

## Approved public theme-runtime boundary

The approved #50 visitor-runtime boundary keeps persisted custom theme code
out of the parent React document. The public `/api/site` response may expose
only the bounded `portfolio_copy`/`public_art_copy` projection and the active
theme metadata, validated light/dark tokens, and size-bounded custom runtime.
The React shell applies copy and token values directly; custom CSS, HTML, and
JavaScript render only in an opaque-origin `iframe` with `sandbox="allow-scripts"`
and a restrictive `default-src 'none'` CSP. The frame receives no
`allow-same-origin`, parent session, form submission, network, or nested-frame
capability. Runtime values over 750,000 characters or runtime failures fail
closed with a visible status while the default shell remains active. Script and
style end tags are escaped before `srcDoc` construction, and no stored runtime
content is inserted into the parent DOM.

This boundary is intentionally narrower than the legacy application: external
providers and executable parent-shell customization remain unsupported. Any
future capability expansion requires a new security review and regression
evidence.

## Approved PHP-compatible piece-runtime exception

GitHub #107 explicitly approves `allow-scripts allow-same-origin` for the
regular piece artwork frame so the React runtime can preserve the PHP camera
and gesture behavior with minimal translation. This exception applies only to
the stored piece runtime; it does not relax the custom theme runtime or other
untrusted projections above.

The exception does not grant a frame forms, popups, top navigation, nested
frames, arbitrary network access, or application secrets. The frame continues
to receive a restrictive CSP, camera/microphone permissions are opt-in and
scoped to the piece capability contract, and capture must release all tracks
on stop, denial, unmount, and repeated toggles. Parent message handlers check
the source window and expected message shape. Server-side ownership and input
validation remain authoritative; same-origin access is a compatibility
mechanism, not an authorization boundary.

The separate artwork-runtime iframe also permits `script-src 'unsafe-eval'`.
Its `connect-src` policy permits only `data:` and `blob:` because the runtime
parses CMS artwork assets that the parent has already inlined into the
document; it still cannot make network requests.
This is required by the generated-art contract: the runtime evaluates stored
piece programs and A-Frame uses `new Function` during startup. The allowance
is confined to the stored-piece document; the PHP-compatible piece exception
adds `allow-same-origin` only so its legacy-compatible camera and gesture code
can operate. The custom theme runtime does not receive this allowance.

## MVP security boundary

The first local MVP should use isolated databases, local test identities,
deterministic provider doubles, no real OAuth credentials, no real AI keys,
and no real syndication. Real external services enter only through separate
approved tasks with documented data exposure and cleanup procedures.

Native media writes remain admin-bound, and new `media_files` rows now carry a
nullable `owner_user_id` relation through the approved additive local migration.
Existing legacy/imported rows remain nullable so coexistence is preserved; the
media-admin guard still controls administration, while the owner relation
supports ownership-aware lifecycle and wrong-owner verification for new native
uploads.

The local rich-content views use a dependency-free browser allowlist before
inserting stored HTML into the DOM. They permit semantic text/media elements,
keep only `alt`, `title`, and `href`/`src` values, and allow authored `http:` or
`https:` links. Same-origin links remain local; cross-origin links are forced
to a new tab with `rel="noreferrer noopener"`. Embedded `src` resources remain
same-origin only. Scripts, inline event/style attributes, unsafe protocols, and
external resources are discarded. This is a local read-rendering boundary; it
does not authorize arbitrary HTML in new write APIs or establish production
security readiness by itself.

Existing deterministic login, comment-write, and admin-write endpoints also
use bounded in-process rate limits keyed by request address and operation
scope. The local deterministic login hook allows five attempts per minute;
comment writes allow thirty and admin writes allow one hundred twenty. Excess
requests receive HTTP 429 with a Retry-After header. A shared store remains
required before multi-process deployment.

## Hostinger questions

Before deployment approval, verify secret storage visibility, TLS enforcement,
runtime process isolation, log retention/redaction, backup access, database
network exposure, upload limits, and restart behavior in hPanel. Public
documentation cannot prove these account-specific controls.

## Security release gate

No secure-MVP claim is valid until the testing strategy passes the controls in
this document and evidence shows that no secret, live connection, unbounded
upload, unauthorized mutation, or misleading provider failure path remains.

The artwork-runtime iframe is intentionally opaque, so the server emits
`Cross-Origin-Resource-Policy: cross-origin` only for the static
`/piece-runtime/*` bundles it must load. This narrowly scoped exception lets
the runtime bootstrap after a cold/mobile reload without adding
`allow-same-origin` or weakening the iframe's no-parent-access sandbox.

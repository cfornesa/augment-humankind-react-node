# API Compatibility Baseline

This is a rewrite-facing summary of the legacy `docs/api.md`. It records
observable contracts that must be verified before replacing the PHP handlers.
It is not permission to expose every internal handler as a new public API.

## Public read contracts

- Site, navigation, pages, feeds, posts, categories, artwork, collections,
  exhibits, media, profile photos, and runtime compatibility endpoints are
  read-only public surfaces unless the route catalog says otherwise.
- Atom, JSON Feed, export JSON, and mf2 endpoints preserve their existing
  formats and aliases. `/feed.xml`, `/atom`, `/feed.json`, `/jsonfeed`,
  `/export.json`, and `/export/json` are durable compatibility URLs.
- Legacy platform paths redirect permanently where a mapped canonical target
  exists, including `/posts/{id}`, `/categories/{slug}`, `/feeds`, `/p/{slug}`,
  and renamed CMS page slugs.
- Public media responses preserve content type, byte delivery, cache behavior,
  and the compatibility CORS requirement needed by embeds and immersive
  surfaces.

## Auth and account contracts

- Public member sign-in supports configured GitHub, Google, Microsoft, and
  Facebook OAuth providers plus email magic links when SMTP is configured.
- Admin access uses the same provider family but requires provider-specific
  allowlists or the configured admin email policy.
- There is no public registration route; account creation happens through
  OAuth or email magic-link sign-in.
- Magic-link tokens are stored as hashes, are single-use, expire after 15
  minutes, and use neutral request responses to reduce account enumeration.
- Login, settings, profile-photo, and ownership behavior must be tested for
  anonymous, authenticated, wrong-owner, expired-token, invalid-state, and
  provider-failure cases.

## Write and content contracts

- Contact form validation, CSRF, honeypot, reCAPTCHA, SMTP delivery, and
  inline success/error behavior are part of the user-facing contract.
- Contact submissions are emailed and not persisted; newsletter signups are
  persisted separately with consent behavior.
- Blog comments support read, create, edit, and delete boundaries. Reactions
  are currently read-only in the legacy application and display zero when no
  rows exist; this behavior must not be accidentally invented or removed.
- Scheduled publishing changes eligible posts to published; syndication stays
  human-initiated and must not become an automatic side effect.

## Rewrite safety boundary

The legacy API documentation names `php scripts/serve-local.php` as a local
launcher, but that launcher verifies and permits normal writes to the copied
live database. It must not be used for rewrite development or tests. The
rewrite uses isolated databases and its own runtime once the architecture and
database gates are approved.

## Verification requirements

For each contract, capture status code, redirect location, content type,
response shape, cache/security headers, authentication state, feature state,
side effects, and failure behavior. Store only sanitized fixtures and
non-secret evidence in the rewrite repository.

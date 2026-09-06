# Rewrite Testing Strategy

Status: Active and executable. Continuous integration runs via `.github/workflows/ci.yml`.
The unified local verification command is `npm run check`.
PostgreSQL persistence verification is executed via `npm run db:postgres:verify`.
Release preflight smoke is executed via `npm run release:verify`.

## Executable test commands

- `npm run check` — runs typecheck, API unit/integration tests, web tests, production build, repository safety scan, and route/column discovery verification.
- `npm run typecheck` — TypeScript checks for both `@augment-humankind/web` and `@augment-humankind/api`.
- `npm run test` — runs both `@augment-humankind/api` (vitest) and `@augment-humankind/web` (node --test).
- `npm run test:web` — runs `@augment-humankind/web` device and origin unit tests.
- `npm run build` — compiles the React production bundle with Vite.
- `npm run safety:verify` — scans repository for prohibited files, unredacted secrets, and tracked `.env`.
- `npm run discovery:verify` — verifies route catalog, route matrix, and database column inventories match expected counts.
- `npm run db:postgres:verify` — provisions disposable PostgreSQL database, applies migrations `0000` through `0004`, tests replay idempotency, metadata queries, BYTEA media roundtrip, rate limits, theme code, transaction rollback, and pool concurrency.
- `npm run release:verify` — runs local release preflight smoke suite with truthful redacted outputs.

## Continuous Integration (CI) Workflow

GitHub Actions runs on every push and pull request to `main` via `.github/workflows/ci.yml`:
1. `quality`: Locked `npm ci`, `npm run check`, and `npm run release:verify` on Node 20.
2. `postgres`: PostgreSQL 16 service container, locked `npm ci`, `npm run db:postgres:verify`, and `npm run db:concurrency:verify`.
No production secrets or live provider credentials are used. Failures fail the build rather than skipping checks.

## Test layers

| Layer | Scope | Required evidence |
|---|---|---|
| Static/lint/type | Web, API, migration scripts, configuration | Clean checks using the approved toolchain |
| Unit | Validation, redirects, feature flags, slugs, ordering, serializers, provider adapters | Deterministic inputs/outputs and failure cases |
| API/integration | Routes, sessions, ownership, CSRF, rate limits, transactions, media, jobs | Isolated test database and response/side-effect assertions |
| Migration | Import, idempotency, foreign keys, sanitization, provenance, media hashes | Repeatable fixture run and reconciliation report |
| Browser | Public shell, navigation, forms, editing, media, embeds, immersive states | Visible foreground browser evidence |
| Accessibility | Semantic structure, labels, keyboard flow, focus, contrast, reduced motion | Automated checks plus manual keyboard/browser review |
| Security | Secrets, cookies, CSRF, authorization, upload inspection, payload bounds, errors | Negative tests and artifact/bundle scan |
| External integration | OAuth, SMTP, reCAPTCHA, AI, syndication, CDN/runtime assets | Mocked tests first; real providers only after explicit approval |

## Contract coverage

Every route in `docs/legacy-route-catalog.md` receives a test disposition.
Core routes require compatibility evidence for status, redirects, content
type, body shape, headers, authentication, feature state, and side effects.
Write routes additionally require invalid input, missing/expired session,
wrong-owner, CSRF, rate-limit, provider failure, and transaction rollback
cases.

## Migration coverage

The migration suite must run against the disposable test database and cover:

- Fresh schema creation and ordered migration application.
- Repeated import behavior and duplicate handling.
- Row counts and foreign-key integrity by domain.
- Slugs, redirects, drafts, soft deletes, timestamps, versions, and ownership.
- Media byte size, MIME type, hash, poster references, and deletion state.
- Scrubbing/invalidation of sessions, reset tokens, OAuth tokens, and secrets.
- Provenance records and rollback/restore evidence.

## Browser coverage

The visible browser pass begins with the public shell and canonical URLs, then
adds authentication, CMS editing, media, blog, artwork, embeds, immersive
surfaces, and camera/audio permission states. Test both enabled and disabled
feature flags, empty/fallback data, reduced motion, narrow viewport, keyboard
navigation, and failed network/provider states.

## Provider policy

No test may use live provider credentials during discovery, migration, or
ordinary local CI. Use deterministic doubles for OAuth callbacks, email,
reCAPTCHA, AI, syndication, and runtime/CDN failures. A real external test
requires a separately approved credential, documented data exposure, and a
cleanup plan.

## QA release checklist

- [ ] Approved architecture and dependency manifest are present.
- [ ] No active constraint or public-route rule is violated.
- [ ] Lint/type/unit/API/migration/browser/security checks pass.
- [ ] Route and API compatibility evidence is attached to the relevant task.
- [ ] No secrets appear in Git, bundles, logs, fixtures, screenshots, or archives.
- [ ] The isolated test database can be recreated and discarded safely.
- [ ] Failure paths are truthful and do not expose sensitive diagnostics.
- [ ] Durable decisions and unresolved verification boundaries are recorded.

IndieWeb-specific checks from the inherited testing skill apply only if the
rewrite intentionally implements those protocols; they are not assumed for
the current CMS scope.

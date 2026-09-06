# FP-19 / GitHub #58 — Restore combined blog filters and persistent site-search controls

## PM-groomed Scope
Preserve the legacy public discovery workflow:
1. Public blog discovery (`/blog` and `/api/posts`) supports combined filtering:
   - `q`: keyword search across `title`, `content_text`, and `content`.
   - `cat`: category slug filter for blog categories.
   - `sort`: `newest` (default), `oldest`, and `relevance` (when `q` is non-empty; falls back to `newest` if `q` is empty).
   - Preserves deterministic tie-breaking (`p.id`) and existing pagination defaults.
2. Public site search (`/search` and `/api/search`):
   - Preserves `type` selection (`posts`, `pieces`, `collections`, `platform-collections`, `exhibits`, `pages`) and `sort` selection (`newest`, `relevance`) in the UI form.
   - Retains query parameters across submission, page reload, and navigation.
3. Privacy and security:
   - Draft, scheduled, and deleted posts remain strictly excluded from public reads (`p.status = 'published' AND p.deleted_at IS NULL`).
   - Query inputs are bounded and safely parameterized (no raw SQL injection).
4. Accessibility:
   - Accessible `<form>` controls with proper `aria-label`, `<label>`, and keyboard navigable selects.

## Acceptance Matrix
- [x] Blog `q`, `cat`, and `sort` combinations match legacy semantics with bounded query inputs and deterministic results.
- [x] Accessible blog filter controls and site-search type/sort controls, preserving selected values on submit, reload, back/forward and filter navigation.
- [x] Published-only, non-deleted privacy preserved; drafts never leak.
- [x] Bounded query inputs, empty states, and safe SQL parameterization.
- [x] Automated PostgreSQL and API test verification.
- [x] Route and behavior matrix documented.

## QA: PASS
- Automated tests: `apps/api/tests/blog-filters.test.ts` (9/9 pass) covering default queries, category filters, text queries, combined parameters, relevance fallback, 400 validation for malformed/oversized inputs, and draft privacy isolation.
- Unit tests: `apps/web/src/search-params.test.ts` (5/5 pass, 16/16 total web suite pass) covering parameter normalization, path generation, and persistence.
- PostgreSQL live harness: `npm run db:postgres:verify` passed all 5 migrations, idempotent replay, schema checks, draft attempt isolation, live blog post category filtering, oldest-first ordering, and relevance fallback on real PostgreSQL.
- Quality gates: `npm run check` and `npm run release:verify` passed with 0 errors across all 244 tests, typecheck, production web build, repository safety verification, and discovery inventory.

## Status
CLOSED — All criteria met and verified.

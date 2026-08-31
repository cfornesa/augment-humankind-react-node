# FP-04a / GitHub #22 — Media picker/library increment

Status: implementation increment complete; issue remains open for complete
cross-domain attachment ownership and browser evidence.

## Completed increment

The authenticated React media manager now supports bounded client-side search
by title/filename and filtering by image, video, audio, model, or other MIME
kind. The result count makes the active filter explicit while preserving the
existing inspected upload, confirmation, replacement, import, and deletion
lifecycle.

## Verification

- `npm run typecheck`: passed.
- `npm run build`: passed.
- `npm run safety:verify`: passed; no secret or prohibited-file matches.
- `npm test`: passed — 166 tests; 7 expected skips.

Remaining cross-domain attachment mapping, ownership decisions, and browser
coverage remain tracked under FP-04a/AH-09a.

## Additional completed increment — site-asset delivery and preview

Site assets now have a same-origin `/api/site-assets/:id` delivery endpoint
backed by the existing `site_assets` LONGBLOB columns. The admin site-asset
surface exposes image, audio, video, and generic-file previews, with an
accessible broken-media alert when a stored binary cannot be rendered. The
endpoint returns bounded invalid-ID/not-found responses and never exposes raw
database details.

Verification for this increment:

- `npx vitest run tests/database.test.ts`: 46 passed.
- Full API suite with local listener permission: 176 passed, 7 expected skips.
- `npm run typecheck`, `npm run build`, `npm run safety:verify`,
  `npm run discovery:verify`, and `git diff --check`: passed.
- The unauthenticated browser render confirmed the new Site assets copy and
  accessible loading/error states; authenticated asset data was not available
  in the local browser session.
- Express-level site-asset delivery tests now verify successful SVG bytes and
  content type plus bounded invalid-ID and missing-asset responses (commit
  `456defb`). The full API suite remains green at 176 passed and 7 expected
  skips.

The issue remains open for ownership/orphan reconciliation, remaining
cross-domain attachment flows, and authenticated browser evidence.

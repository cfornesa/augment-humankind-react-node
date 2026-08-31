# FP-09a/#31 native exhibits increment

## Scope

Expose the native exhibit media fields that the Node API already persists for
non-binary exhibit items, while preserving ordered media editing and the
existing admin validation boundary.

## Implementation

- The React exhibit media editor now conditionally exposes iframe HTML for
  `iframe` items.
- It now exposes HTML content and a constrained wrapper class for `content`
  items.
- Existing caption, poster, dimensions, placard notes, thumbnail, ordering,
  status, and comments controls remain available.
- The existing edit request continues to submit the complete ordered
  `mediaItems` payload, so these fields round-trip through the existing API.
- The editor now exposes native exhibit collection assignment checkboxes and
  the legacy `archived` status alongside draft and active.
- Collection assignment, archived status, ordered media, captions, poster
  references, metadata, delete, reorder, CSRF, and admin authorization are
  covered by the API/database test boundary.

## Verification

- `npm run typecheck` passed.
- `npm run build` passed.
- `git diff --check` passed.
- `npm run safety:verify` passed.
- `npm run discovery:verify` passed.
- `npm test` passed: 173 tests passed, 7 expected skips.

## Completion

QA passed for the issue acceptance boundary. The React editor exposes the
remaining collection/status controls, while the existing API and database
tests cover protected CRUD, ordering, media references, captions, metadata,
and public ordered reads. GitHub issue #31 is closed as COMPLETED after the
QA evidence was posted and the remote closure was verified.

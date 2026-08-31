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

## Verification

- `npm run typecheck` passed.
- `npm run build` passed.
- `git diff --check` passed.
- `npm test` passed: 166 tests passed, 7 expected skips.

## Handoff

This is an implementation increment, not closure of the full issue. Complete
ownership checks, all mutation paths, and real-browser evidence remain open;
GitHub issue #31 remains open pending that broader reconciliation.

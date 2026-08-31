# FP-06b / GitHub #27 — Comments, moderation, and reactions complete

Status: complete after full acceptance QA and GitHub closure.

## Completed increment

Reaction deletion now accepts both the rewrite API path
`/api/admin/reactions/:id/delete` and the legacy-compatible
`/admin/reactions/:id/delete` path. Both paths retain the existing admin,
CSRF, validation, not-found, and permanent-deletion behavior.

## Verification

- `npm test`: passed — 166 tests; 7 expected skips.
- Existing reaction inventory/moderation route coverage remains passing.

QA PASS was posted to GitHub issue #27 and the issue was closed as COMPLETED.

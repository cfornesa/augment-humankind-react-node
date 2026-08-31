# FP-06b / GitHub #27 — Moderation increment

Status: implementation increment complete; issue remains open for broader
moderation parity and browser evidence.

## Completed increment

Reaction deletion now accepts both the rewrite API path
`/api/admin/reactions/:id/delete` and the legacy-compatible
`/admin/reactions/:id/delete` path. Both paths retain the existing admin,
CSRF, validation, not-found, and permanent-deletion behavior.

## Verification

- `npm test`: passed — 166 tests; 7 expected skips.
- Existing reaction inventory/moderation route coverage remains passing.

Remaining comment/reaction moderation parity and browser evidence remain
tracked under FP-06b/AH-10.

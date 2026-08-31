# FP-09b / GitHub #25 — Platform collection increment

Status: implementation increment complete; issue remains open for complete
collection/media ownership and browser evidence.

## Completed increment

The authenticated React platform-collection editor now exposes the selected
items in their persisted order and provides bounded Up/Down controls. The
existing save request sends that order for both art pieces and ready media
assets, preserving the database `sortOrder` contract.

## Verification

- `npm run typecheck`: passed.
- `npm run build`: passed.
- `git diff --check`: passed.

Remaining platform-collection parity and browser evidence remain tracked under
FP-09b/AH-11.

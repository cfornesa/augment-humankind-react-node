# FP-02a/#21 managed-form checkbox increment

## Scope

Render the existing managed-form checkbox field type with native checkbox
semantics in the React public form surface.

## Implementation

- `checkbox` fields now render as checkbox inputs with the configured required
  state and a stable submitted value.
- Checkbox help text remains associated with the field and wraps cleanly on
  narrow layouts.
- The API normalizes native `on`/missing checkbox submissions to the legacy
  `1`/empty-value contract before required-field checks and contact delivery.
- Existing text, email, URL, number, textarea, and select rendering is
  unchanged.

## Verification

- `npm run typecheck` passed for both web and API workspaces.
- `npm run build` passed for the React production bundle.
- `npm test` passed: 167 tests passed, 7 expected skips.
- `git diff --check` passed.
- `npm run safety:verify` passed with no secret matches.

The root package currently has no `lint` script or lint dependency, so that
documented command is unavailable; no dependency was added for this narrow
increment.

## Handoff

This is a narrow implementation increment. Full multi-viewport browser and
accessibility evidence remains required before closing GitHub issue #21.

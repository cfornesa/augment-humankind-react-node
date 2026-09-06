# P0 — Prevent Replit publish from re-adding invalid version uniqueness

## Goal

Remove the target-only `art_piece_versions_piece_version_unique` constraint
from the Replit development PostgreSQL database so the publish schema gate no
longer proposes a migration that fails on retained duplicate version numbers.

## Acceptance criteria

- [x] PostgreSQL migration `0005-remove-invalid-version-uniqueness.sql` drops
  only the named constraint and is safe to run repeatedly.
- [x] The repair does not delete, rewrite, or renumber any rows.
- [x] Contract coverage proves both the historical non-uniqueness rule and the
  absence of destructive SQL in the repair.
- [ ] Operator applies the migration to Replit development and confirms the
  publish review no longer proposes the constraint.
- [ ] Operator republishes and records a successful schema gate and smoke.

## Status

Engineering complete; awaiting the separately authorized Replit development
database migration and publish verification.

## Scope boundary

Do not select Replit's delete-data option. Do not change the public API or
rewrite retained version history. Production remains untouched until the
operator verifies the development schema review.

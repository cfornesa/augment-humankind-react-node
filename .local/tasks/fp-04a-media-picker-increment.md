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

## Additional implementation increment — local authenticated browser prerequisite

The local parity database contained the legacy `users` table but lacked the
`sessions` table required by the existing Node authentication repository. Added
the project-owned `0003-local-auth-sessions.sql` migration using the legacy
session shape, so local development authentication can be verified without
writing the production MySQL database. This is a local backend prerequisite for the
authenticated #22 browser evidence, not an ownership/schema decision for media.

Verification: the isolated local stack authenticated the configured local
administrator, loaded `/admin/site-identity`, rendered all three existing site
asset image previews through the same-origin endpoint, and produced no browser
console errors. The temporary local role change used for this check was
restored to `owner`; no shared-source or production write occurred.

## Additional implementation increment — site-asset replacement

Added the existing admin site-asset replacement flow. The route reuses
server-side byte inspection and the media-admin CSRF/rate-limit guard, replaces
the binary and metadata in place while preserving the asset ID/key, records a
`site_asset_replace` audit event, and returns bounded not-found/validation
responses. API coverage verifies the replacement response and exact metadata.

Verification: full API suite 176 passed and 7 expected skips; typecheck, build,
safety, discovery, and diff checks passed. The issue remains open for the
cross-domain ownership/orphan decision and remaining attachment workflows.

Authenticated browser verification also passed on the isolated local stack:
each existing site asset exposed the `Replace asset` control and the browser
reported no console errors. Temporary local administrator-role state was
restored after the check.

## Additional implementation increment — profile-photo replacement and deletion

Profile-photo writes now persist the owning `user_id` required by the approved
`profile_photo_assets` schema. Replacement updates the active user's image
pointer and removes that user's prior owned photo assets after the replacement
is successful; when a pool connection is available, the write is transactional.
Deletion clears the user pointer and removes all assets owned by that user,
including orphaned prior replacements. The admin and self-service routes both
reuse this repository lifecycle.

Verification for this increment:

- Profile-photo repository lifecycle tests cover ownership-linked replacement,
  prior-asset cleanup, and deletion cleanup.
- Authenticated API boundary coverage now verifies CSRF-protected profile-photo
  upload and deletion responses; the authenticated browser surface exposes the
  upload and remove controls with no console errors.
- Full API suite with local listener permission: 178 passed, 7 expected skips.
- `npm run typecheck`, `npm run build`, and `git diff --check`: passed.

The issue remains open for the unresolved cross-domain attachment ownership
mapping, remaining applicable attachment workflows, and any final browser
coverage required by the acceptance criteria.

## Ownership decision approved for local implementation

The additive local `media_files.owner_user_id` migration is now approved by
the project owner. It preserves nullable ownership for legacy/imported rows,
stamps new native uploads with the authenticated owner, and enables the
remaining wrong-owner and orphan-lifecycle verification without changing the
production MySQL database in this step.

The source boundary is the production MySQL database for augmenthumankind.com,
currently shared by the existing PHP application and the React/Node rewrite;
there is no separate PHP database. The guarded reconciliation confirmed that
the ownership migration preserves all 41 comparable source tables and media
bytes. It also recorded pre-existing local-only drift in three operational
areas: three newer production audit rows and `updated_at` differences on two
navigation rows and one user row. These are not migration failures and remain
subject to explicit local synchronization approval rather than being silently
overwritten.

The complete owner-by-owner scope and applicability decision is recorded in
`docs/media-attachment-matrix.md`; this is an existing-issue artifact for
FP-04a/#22, not a new task.

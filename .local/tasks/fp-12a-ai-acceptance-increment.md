# FP-12a / GitHub #34 — AI accepted-result persistence increment

Status: complete within the approved local provider-free boundary. GitHub issue
#34 is closed as COMPLETED.

## Completed increment

- Structured theme responses may be parsed from bounded JSON/code-fenced output.
- The React admin theme screen presents the structured result for review and
  requires an explicit acceptance action.
- Acceptance persists the code through the existing snapshot-backed theme save
  path and records vendor, model, prompt hash/length, output lengths, actor,
  and `accepted: true` in the audit event. No provider secret or prompt body is
  persisted.
- Existing generated-piece and refined-version save paths remain review-first
  and append-only.
- Media alt-text now has an explicit review/accept endpoint that preserves the
  existing title, updates only the accepted bounded result, and records hashed
  prompt provenance in the audit log.
- Media-library title text now uses the same field-scoped review/accept
  boundary. Its dedicated `ai_text_media` feature flag is selected by the
  generic AI processor, and acceptance preserves the other media field while
  recording bounded prompt/result hashes and audit metadata.
- Page-section text now has an explicit review/accept endpoint that persists
  only the reviewed result and records prompt/result hashes, lengths, vendor,
  model, actor, and `accepted: true` in the audit log. The page editor exposes
  bounded draft generation plus review, edit, and acceptance controls.
- Blog post-section text now has the same feature-gated, draft-first review and
  explicit acceptance boundary. The accepted content update is isolated from
  heading, wrapper, ordering, and other post fields, and its audit event stores
  only bounded provenance metadata and hashes.
- Native exhibit description and placard-note text now have the same
  feature-gated, draft-first review and explicit acceptance boundary. The
  accepted update is restricted to the selected text column and records the
  selected field plus bounded hashed provenance.
- Platform-collection description, artist-statement, and biography text now
  have the same feature-gated, draft-first review and explicit acceptance
  boundary. Collection membership, ordering, dimensions, thumbnail, and iframe
  code are not touched by text acceptance.

## Verification

- Focused AI/health suite: 77 passed.
- Full API suite: 167 passed, 7 skipped.
- Exhibit acceptance route coverage includes the placard-notes field and
  verifies the corresponding audit event.
- Platform-collection acceptance coverage includes the artist-statement field
  and verifies the corresponding audit event.
- Media acceptance coverage includes the title field and verifies that the
  accepted response identifies the selected field.
- Full API suite after the platform-collection slice: 167 passed, 7 skipped;
  web/API typecheck, production build, and diff validation passed.
- Full API suite after the media-library slice: 167 passed, 7 skipped;
  web/API typecheck, production build, diff validation, and repository safety
  verification passed.
- `npm run typecheck`: passed.
- `npm run build`: passed.
- `npm run safety:verify`: passed with no secret or prohibited-file matches.
- `npm run discovery:verify`: passed with all route and source inventory
  dimensions reconciled.

Cancellation/recovery and provider-profile work is outside this completed
local acceptance boundary and remains governed by the parent capability and
deployment decisions; it does not reopen GitHub issue #34.

# FP-18 / GitHub #56 — Complete contextual artwork generation, refinement, and version review parity

## PM-groomed scope
Complete the legacy artwork authoring loop end to end:
1. Allow creating new artworks initialized from active supported starter templates (`art_piece_starter_templates`).
2. Load selected piece and version actual HTML/CSS/JS source, engine, supported generation mode, media intents, and optional settings into the editor.
3. Support contextual AI generation and scoped refinement (`visual`, `audio`, `combined`) honoring enabled profile and persona selection, current source, and confirmed owned media context without credential exposure or extra egress.
4. Validate structured plans (`PLAN:`) and search/replace patches (`PATCH <html|css|js>:` with `SEARCH` / `REPLACE`), rejecting ambiguous or unmatched patches and enforcing engine canvas management rules (e.g. no HTML mutations for `p5`, `c2`, `three`).
5. Surface the plan, editable proposed source, diff, and sandboxed preview in the React UI before explicit acceptance or rejection/cancellation.
6. Retain code-producing rejected/failed attempts as non-current recoverable drafts (`is_draft_attempt = 1`), isolated from public reads.
7. Atomically promote drafts to current on acceptance, guarding against stale base versions and double submission while preserving media references and settings.
8. Verify all behaviors with isolated PostgreSQL and unit/component tests wired into CI verification.

## Acceptance matrix
- [ ] Existing generation, preview and version-edit URLs select the correct piece/version and load its real HTML/CSS/JS, engine, supported generation mode, media intents and optional settings. Template creation uses active supported starter templates; inactive/unsupported choices produce truthful states.
- [ ] Generate/regenerate/refine requests honor authorized enabled profile/persona selection, selected engine/mode, bounded current source and confirmed owned media context. No plaintext keys, implicit provider substitution or additional egress.
- [ ] Visual-only, audio-only and combined refinement preserve excluded source/settings. Validate structured plans/patches and patch anchors; invalid, ambiguous or unmatched patches cannot replace accepted content.
- [ ] The React workflow displays plan, editable proposed source, diff and sandboxed before/after preview before acceptance. Reject/cancel leaves the accepted version unchanged; unsaved edits survive timeout, malformed output, network failure and bounded explicit repair attempts.
- [ ] Accepted changes use the existing version/media/audit boundary, retain unchanged sonic/camera/overlay/placement, generation-mode/profile/persona and provenance fields, and do not fabricate absent optional data. Media references retain ownership, intent and ordering.
- [ ] Code-producing failed/rejected attempts remain recoverable as non-current drafts with bounded sequence/attempt metadata using the existing legacy capability; errors with no usable output do not fabricate versions. Selecting/editing/forking a draft and retrying is usable; drafts never leak into public reads.
- [ ] Acceptance creates one current version atomically, rejects stale base versions and duplicate acceptance, and preserves prior history on persistence/audit/media failure. Report any partial outcome truthfully; no automatic publishing.
- [ ] Isolated PostgreSQL API tests and deterministic provider/browser tests exercise template create, selected-version edit, scoped refinement, preview, accept/reject/cancel, stale writes, double-submit, media/optional-field preservation, draft recovery, keyboard/focus/status and invalid output. Use #54's harness and wire focused checks into #55's verification entry point.

## Constraints and explicit boundaries
- Read-only legacy reference (`legacy/`); no modifications to `legacy/`.
- No plain secrets or API tokens in code or logs.
- Draft attempts (`is_draft_attempt = 1`) must never leak into public artwork endpoints or public feeds.
- Atomic acceptance and stale-version check prevents race conditions and duplicate submissions.
- Sandboxed iframe (`sandbox="allow-scripts"`) isolates runtime rendering.

## Status
ACTIVE / IN PROGRESS — Implementation underway.

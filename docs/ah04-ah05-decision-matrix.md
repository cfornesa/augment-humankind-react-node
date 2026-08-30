# AH-04/AH-05 Decision Matrix

The machine-readable inventory is complete, but the following decisions still
require explicit human/PM review before the dependent parity work is treated
as fully approved. This document is supplemental; the canonical crosswalk
remains `docs/behavior-crosswalk.md`.

1. **Live-only `art_piece_categories` table**
   - Working position: preserve it as a source relationship pending provenance review.
   - Alternatives: retire it, merge it into another taxonomy, or redesign the relationship.
   - Evidence needed: source migration/handler provenance and isolated-target relationship tests.
   - Owner: PM + engineer.
2. **Public route compatibility**
   - Working position: preserve declared legacy URLs and add only approved rewrite rows.
   - Alternatives: redirect, retire, or redesign a route.
   - Evidence needed: route-by-route source handler/status/content-type evidence and URL approval.
   - Owner: PM.
3. **Public API response contracts**
   - Working position: preserve approved read contracts and redesign internals only.
   - Alternative: change response shape or status semantics.
   - Evidence needed: contract fixtures, consumer review, and explicit API approval.
   - Owner: PM + engineer.
4. **Authentication/provider boundary**
   - Working position: preserve user capability with local deterministic identity doubles.
   - Alternatives: OAuth, magic-link, SMTP, or another provider.
   - Evidence needed: provider decision, secret-handling plan, and failure-path tests.
   - Owner: human + PM.
5. **Media storage and delivery**
   - Working position: preserve media fidelity with inspected, bounded local handling.
   - Alternative: object storage, CDN, or another delivery boundary.
   - Evidence needed: LONGBLOB/source relationship review, ownership tests, and deployment limits.
   - Owner: human + engineer.
6. **Scheduled jobs and syndication**
   - Working position: preserve behavior with protected local jobs and human-initiated external actions.
   - Alternatives: Host cron, a queue, or automatic provider delivery.
   - Evidence needed: idempotency/failure evidence plus Hostinger/runtime approval.
   - Owner: human + PM.
7. **Camera/audio/immersive behavior**
   - Working position: preserve truthful permission and unavailable-device states.
   - Alternatives: defer, redesign, or add runtime libraries/vendors.
   - Evidence needed: browser permission, cleanup, fallback, and reduced-motion evidence.
   - Owner: human + PM.

Until these rows are reviewed, AH-04 is a completed machine-inventory pass but
not a fully accepted parity baseline, and AH-05 remains human-review blocked.

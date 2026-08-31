# FP-11a / GitHub #33 — immersive permissions handoff

The local rewrite provides explicit usable states for secure-context,
unsupported-device, denial, user-gesture, fullscreen, orientation, and
reduced-motion behavior. MediaStream tracks are released on stop, replacement,
unmount, runtime iframe failure, and an externally ended device track. The
generated piece remains isolated by the sandbox/CSP boundary.

Typecheck, production build, diff validation, and full API regression pass.
The dependency-free device doubles cover secure-context/media-API fallback,
permission denial, idempotent release, and externally ended tracks. The local
browser visibly exposes the user-gesture controls and explicit idle state; no
provider or runtime vendor was added.

Completion QA: `npm run typecheck`, `npm run build`, `npm test` (174 passed, 7
skipped), `npm run --workspace @augment-humankind/web test` (4 passed),
`npm run safety:verify`, `npm run discovery:verify`, and `git diff --check` all
passed. GitHub issue #33 is closed as COMPLETED.

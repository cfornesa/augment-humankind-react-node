# FP-11a / GitHub #33 — immersive permissions handoff

The local rewrite provides explicit usable states for secure-context,
unsupported-device, denial, user-gesture, fullscreen, orientation, and
reduced-motion behavior. MediaStream tracks are released on stop, replacement,
unmount, runtime iframe failure, and an externally ended device track. The
generated piece remains isolated by the sandbox/CSP boundary.

Typecheck, production build, diff validation, and full API regression pass.
Real device/browser permission doubles and hardware-specific visible checks
remain external capability evidence; no provider or runtime vendor was added.

Implementation increment QA: `npm run typecheck`, `npm run build`, `npm test`
(174 passed, 7 skipped), `npm run safety:verify`, `npm run discovery:verify`,
and `git diff --check` all passed. The issue remains open for deterministic
device doubles and visible browser evidence.

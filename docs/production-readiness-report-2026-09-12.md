# Production readiness — 2026-09-12

## Result: NO-GO / republish required

Local readiness is green, and published f0a4eb8 has partial production
evidence. The production gate is not complete because the follow-up fixes
`e555805` and `ddb241d` are local and have not been republished.

Rechecked on 2026-09-12: `origin/main` and local `HEAD` were aligned at
`f0a4eb8` for the republished check. Published smoke probes pass; the module
graph and immersive wall pass. The normal collection route still reports a
CSP EvalError for selected P5/C2 content, and the exhibit preview projection
fix is not deployed.

## Passed local gates

- `npm run check`
- `npm run release:verify`
- Repository safety and discovery inventory verification
- API and web focused tests for #94, #97, #102, and #105

## Outstanding production gates

1. Publish the non-empty commits `e555805` and `ddb241d`.
2. Verify `/immersive/pieces/50?embed=1` loads the complete local Three.js
   module graph from the opaque sandbox.
3. Verify `/collections/painful-growth-mistral-vibe` and its embed route at
   desktop and mobile fixed viewports; confirm the Three.js wall contains all
   four ordered items and the selected runtime preserves intended renderer
   identity.
4. Verify `/immersive/exhibits/the-emerging`; confirm `/media/144` is shown
   as the wall preview rather than `Preview unavailable.`

The rostered production-readiness executor was unavailable in this
environment. This report therefore records the local checks and the exact
external gate rather than claiming production readiness by substitution.

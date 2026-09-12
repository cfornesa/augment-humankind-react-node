# Production readiness — 2026-09-12

## Result: NO-GO / handoff required

Local readiness is green, but the production gate is not complete. The
current branch is ahead of `origin/main`; the non-empty implementation commits
have not been pushed or republished, so no published browser evidence exists
for the new revision.

Rechecked on 2026-09-12: `origin/main` remains `dde0def` while the local
branch is ahead by ten commits. The published smoke probes pass, but the
published `OrbitControls.js` response still lacks
`Access-Control-Allow-Origin`, confirming that the #94 fix is not deployed.

## Passed local gates

- `npm run check`
- `npm run release:verify`
- Repository safety and discovery inventory verification
- API and web focused tests for #94, #97, #102, and #105

## Outstanding production gates

1. Push the local commits to `main` and manually republish. The latest
   immersive-wall implementation is `57d46e1`, with failure isolation and
   retry hardening in `9a6b583`.
2. Verify `/immersive/pieces/50?embed=1` loads the complete local Three.js
   module graph from the opaque sandbox.
3. Verify `/collections/painful-growth-mistral-vibe` and its embed route at
   desktop and mobile fixed viewports; confirm the Three.js wall contains all
   four ordered items and the selected runtime preserves intended renderer
   identity.
4. Verify `/immersive/exhibits/the-emerging`; confirm #97's approved
   structured media source or the truthful no-source fallback.

The rostered production-readiness executor was unavailable in this
environment. This report therefore records the local checks and the exact
external gate rather than claiming production readiness by substitution.

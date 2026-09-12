# Production readiness — 2026-09-12

## Result: GO

Local readiness is green, and published fad984f contains the verified
follow-up fixes `e555805` and `ddb241d`.

Rechecked on 2026-09-12: `origin/main`, local `HEAD`, and production were
aligned at `fad984f`. Published smoke probes pass; the module graph, normal
collection selections, immersive wall, isolated Three.js route, and exhibit
preview all pass.

## Passed local gates

- `npm run check`
- `npm run release:verify`
- Repository safety and discovery inventory verification
- API and web focused tests for #94, #97, #102, and #105

## Production evidence

1. `/immersive/pieces/50?embed=1` loads the complete local Three.js
   module graph from the opaque sandbox.
2. `/collections/painful-growth-mistral-vibe` and its embed route at
   desktop and mobile fixed viewports; confirm the Three.js wall contains all
   four ordered items and the selected runtime preserves intended renderer
   identity.
3. `/immersive/exhibits/the-emerging` shows `/media/144`
   as the wall preview rather than `Preview unavailable.`

The published checks were performed after republish, and the repository-wide
local gates passed. Production readiness is GO.

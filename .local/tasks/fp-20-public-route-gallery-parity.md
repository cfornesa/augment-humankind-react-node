# FP-20 / GitHub #65 — Public route and gallery interaction parity

Status: COMPLETE — PM, engineer, QA, reconciliation, and GitHub closure complete.

Issue: https://github.com/cfornesa/augment-humankind-react-node/issues/65

## PM acceptance matrix

| Criterion | Evidence/plan | Automated owner |
| --- | --- | --- |
| Catalogued public routes have explicit React, redirect, or approved boundary ownership with consistent canonical targets | Keep the route inventory beside the implementation; cover Vite/API redirect parity and direct React route classification | `apps/api/tests/redirects.test.ts`, web route tests |
| Immersive exhibit aliases and environment-dependent redirects behave consistently | Share one redirect target function between API and Vite; test `/immersive/exhibits/:slug` and existing legacy aliases | API/Vite tests |
| Exhibit media is a keyboard-operable carousel with captions, lazy activation/fallback, and reduced-motion-safe behavior | Add a semantic carousel component; activate only the selected slide and pause/teardown inactive video/iframe content | web unit tests + browser smoke |
| Piece/collection/embed/immersive behavior remains safe | Add explicit embed-copy/share/immersive links; keep opaque-origin iframe sandbox and explicit device controls unchanged | web unit tests + browser smoke |
| Route-to-component inventory exists and is reconciled | Record the active route map in this task and keep tests tied to route ownership | task evidence + tests |
| Populated and empty states work at desktop/mobile sizes without console errors | Use deterministic fixture data and empty fixture; run typecheck/test/build and browser checks | repository runner/browser harness |

Constraints: no public URL redesign, schema change, vendor, or sandbox loosening; legacy remains read-only; mutations use isolated fixtures only.

Out of scope: public visual-system/theme parity (#66) and admin IA/visual parity (#67).

## Route-to-component inventory

| Route family | React owner / boundary |
| --- | --- |
| `/portfolio`, `/portfolio/pieces`, `/pieces`, `/portfolio/exhibits`, `/portfolio/art-media`, `/portfolio/exhibit-collections`, `/portfolio/platform-collections`, `/collections` | `PortfolioView` |
| `/portfolio/exhibit/:slug` | `PortfolioView` → `ExhibitMediaCarousel` |
| `/portfolio/collection/:slug` | `PortfolioView` native collection detail |
| `/collections/:slug` | `PortfolioView` platform collection detail |
| `/pieces/:id` | `PortfolioView` piece detail + sandboxed runtime |
| `/embed/pieces/:id`, `/immersive/pieces/:id` | `RuntimePieceView` + existing explicit device controls |
| `/immersive/collections/:slug` | `RuntimeCollectionView` |
| `/immersive/images/:ref` | `ImmersiveImageView` |
| `/feeds`, `/posts/:id`, `/categories/:slug`, `/portfolio/categories`, `/portfolio/category/:slug` | Vite/API permanent redirect boundary |
| `/immersive/exhibits/:slug` | Vite/API permanent redirect boundary → `/immersive/collections/:slug` |

## QA command matrix

- `npm run typecheck`
- `npm run test`
- `npm run build`
- focused redirect and web interaction tests
- deterministic browser smoke at desktop and mobile viewports, including empty fixture and console-error assertion

Replit-only evidence remains limited to the published-origin route smoke; no local check depends on a user-operated terminal or browser.

## Handoff evidence

- QA comment: GitHub issue #65, `## QA: PASS`, posted 2026-09-06.
- Remote issue state: CLOSED, verified in GitHub after comment submission.
- Commits: `3ab8cd5`, `21bf5b0`.

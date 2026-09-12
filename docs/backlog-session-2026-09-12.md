# Backlog session — 2026-09-12

## Scope and provenance

This sequential session processed the four user-selected issues #94, #97,
#102, and #105 after synchronizing with remote `main` (`f0a4eb8`). The
criterion-ready contracts were updated on GitHub before implementation. The
rostered external engineer/reviewer/QA services were unavailable, so this
session records the required substitution explicitly: Codex current session,
GPT-5 family, medium effort. Second opinion was not independently available.

## Issue gates

| Issue | PM/scoping | Engineering | QA | Reconciliation | Terminal state |
|---|---|---|---|---|---|
| #94 | PASS — opaque-origin module graph contract | PASS — `c53e6a7` + `ddb241d` | PASS local + published f0a4eb8 | Published module graph and isolated Three.js route pass; final closure waits for ddb241d republish |
| #97 | PASS — PHP `previewImage` precedence contract | PASS — `c325c62` + `e555805` | PASS local; published f0a4eb8 exposes projection gap | Approved `/media/144` exists; e555805 must be republished and rechecked |
| #102 | PASS — all ordered collection items/stage contract | PASS — `3d708d3` + `57d46e1` + `9a6b583` + `ddb241d` | PASS wall published; normal-route runtime pending | Republish ddb241d, then recheck P5/C2/Three/SVG on normal route |
| #105 | PASS — PHP-style immersive wall contract | PASS — `c53e6a7` + `3d708d3` + `57d46e1` + `9a6b583` | PASS published f0a4eb8 | Desktop/mobile wall and shell checks pass; final closure coordinated with republish |

## Verification evidence

- Focused #94 API runtime test: 81 tests passed, including `Origin: null`,
  ACAO, no credentials, and CORP assertions.
- Focused #97 web precedence test: 93 tests passed.
- Focused #102/#105 public catalog and runtime collection tests: 94 tests
  passed, including order, four-item projection, engine identity, Three.js
  wall composition, bounded live budget, keyboard navigation, and fallbacks.
- Full `npm run check`: passed.
- Full `npm run release:verify`: passed; local MVP checks all passed.
- Final failure-isolation update: `npm run check` and `npm run release:verify`
  both passed after `ddb241d`.
- Published f0a4eb8: Three.js wall, module graph, shell boundary, selected
  controls, and mobile no-overflow passed; normal collection P5/C2 selection
  exposed a CSP EvalError, and the published exhibit wall did not yet receive
  its approved `/media/144` preview projection.

## Handoff boundary

No issue was closed because `ddb241d` and `e555805` are not yet published and
the acceptance criteria require fixed-viewport browser evidence on the new
revision. The next action is to publish that revision, then recheck #97 and
#102 before final GitHub closure; #94 and #105 already have production
evidence on f0a4eb8 but remain coordinated with the shared-runtime republish.

# Backlog session — 2026-09-12

## Scope and provenance

This sequential session processed the four user-selected issues #94, #97,
#102, and #105 after synchronizing with remote `main` (`733715f`). The
criterion-ready contracts were updated on GitHub before implementation. The
rostered external engineer/reviewer/QA services were unavailable, so this
session records the required substitution explicitly: Codex current session,
GPT-5 family, medium effort. Second opinion was not independently available.

## Issue gates

| Issue | PM/scoping | Engineering | QA | Reconciliation | Terminal state |
|---|---|---|---|---|---|
| #94 | PASS — opaque-origin module graph contract | PASS — `c53e6a7` | PASS local | GitHub QA comment `5645083171`; remote publish pending | handed-off |
| #97 | PASS — PHP `previewImage` precedence contract | PASS — `c325c62` | PASS local | GitHub QA comment `5645083494`; approved source + publish pending | handed-off |
| #102 | PASS — all ordered collection items/stage contract | PASS — `3d708d3` + `57d46e1` + `9a6b583` | PASS local | GitHub QA comments `5645083870`, `5645112711`, `5645124758`; remote publish pending | handed-off |
| #105 | PASS — PHP-style immersive wall contract | PASS — `c53e6a7` + `3d708d3` + `57d46e1` + `9a6b583` | PASS local | GitHub QA comments `5645084288`, `5645113120`, `5645125055`; remote publish pending | handed-off |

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
  both passed after `9a6b583`.

## Handoff boundary

No issue was closed because the implementation commits are local and the
acceptance criteria require published fixed-viewport browser evidence. The
next action is to push the non-empty commits, manually republish, and run the
published routes in order. #97 must also confirm an approved structured source
exists before expecting a non-fallback thumbnail.

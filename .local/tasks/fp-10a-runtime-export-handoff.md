# FP-10a / GitHub #32 — runtime assets and export handoff

The local rewrite resolves attached media references inside the isolated
runtime and complete ZIP exports, rewrites CSS/HTML/JavaScript references with
safe archive paths, enforces sandbox/CSP boundaries, and validates bounded PNG
capture inputs. Automated artifact and API coverage passes.

The admin editor now renders saved source in the existing isolated runtime
preview and offers guarded canvas-to-PNG capture through the existing bounded
thumbnail endpoint. Missing canvases, opaque/unsupported browser export, and
unsaved artwork produce truthful messages; file upload behavior remains
available as a fallback. No external runtime or provider was added.

QA increment: `npm test` passed (174 passed, 7 skipped); `npm run typecheck`,
`npm run build`, `npm run safety:verify`, `npm run discovery:verify`, and
`git diff --check` passed. Hardware-specific capture modes and browser/device
capability evidence remain open boundaries, so this task is not complete and
the GitHub issue remains open.

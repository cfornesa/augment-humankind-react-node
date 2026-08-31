# FP-10a / GitHub #32 — runtime assets and export handoff

The local rewrite resolves attached media references inside the isolated
runtime and complete ZIP exports, rewrites CSS/HTML/JavaScript references with
safe archive paths, enforces sandbox/CSP boundaries, and validates bounded PNG
capture inputs. Automated artifact and API coverage passes.

The admin editor now renders saved source in the existing isolated runtime
preview and offers guarded canvas-to-PNG capture through the existing bounded
thumbnail endpoint. Runtime media is fetched through the same-origin parent,
bounded, and inlined as data URLs before the opaque sandbox document is
constructed. Missing canvases, opaque/unsupported browser export, and unsaved
artwork produce truthful messages; file upload behavior remains available as a
fallback. No external runtime or provider was added.

Visible browser verification loaded available artwork #123, confirmed the
opaque `allow-scripts` sandbox, and confirmed a referenced media asset rendered
inside the runtime. `npm test` passed (174 passed, 7 skipped); `npm run
typecheck`, `npm run build`, `npm run safety:verify`, `npm run
discovery:verify`, and `git diff --check` passed. This task is complete within
the approved provider-free boundary and GitHub issue #32 is closed as
COMPLETED.

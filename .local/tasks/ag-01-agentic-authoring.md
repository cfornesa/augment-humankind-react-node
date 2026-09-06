# AG-01 / GitHub #57 — Plan-preview-approve agentic piece creation and targeted layer editing

## PM-groomed Scope
Build the plan-preview-approve agentic workflow on top of #56's authoring parity:
1. Orchestrator supports both new piece creation and targeted edits to supported piece regions/layers:
   - Target vocabulary: `background`, `visual-object`, `audio`, `overlay`, `settings`, `metadata`, or explicit code targets `html`, `css`, `js`.
   - Ambiguous/unsupported targets prompt for clarification without mutating accepted content.
2. Server-owned allowlist limits operations to authorized draft creation, bounded source/setting edits, and confirmed owned media references. Treat output as data; strictly disallow arbitrary commands, credential access, or unauthorized mutations.
3. Bounded budget: max steps (3: plan -> prepare -> validate), max retries (1), timeout (30s), payload limits (500KB per field).
4. Review interface in React UI shows proposed plan, targeted regions, line-by-line source diff, and isolated iframe preview (`sandbox="allow-scripts"`).
5. Approval binds to the exact proposal, base version, and piece ID. Server re-validates `expectedVersionNumber` (guards against stale base versions and duplicate clicks).
6. Provenance stored in `structured_spec` JSON on `art_piece_versions`. Recoverable non-current drafts (`is_draft_attempt = 1`) never leak into public reads.
7. Verification with PostgreSQL database harness, unit tests, and CI suite.

## Acceptance Matrix
- [x] Bounded orchestration for creation and targeted edits (plan -> prepare -> validate -> preview -> approve/reject).
- [x] Server allowlist restricts actions to safe content mutations.
- [x] Visible budget constraints (steps, timeout, size).
- [x] Plan, changed targets, diff, and isolated sandboxed preview in React UI.
- [x] Server-enforced base-version and proposal-bound approval with duplicate-click protection.
- [x] Atomic acceptance creates recoverable version with `structured_spec` provenance; drafts remain isolated from public.
- [x] Deterministic unit, PostgreSQL, and release verification.
- [x] Adapter contract documented for future editors.

## Status
CLOSED — Verified by QA, issue #57 closed.

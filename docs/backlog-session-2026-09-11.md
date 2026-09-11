# Backlog session ledger — 2026-09-11

This ledger records the sequential backlog-session pass for the 13 GitHub
issues that were open at intake. GitHub is the source of truth; `_docs/tasks.md`
and `docs/task-distillation.md` contain the reconciled manifest.

## Stage provenance

| Stage | Requested roster | Actual executor | Effort | Substitution |
|---|---|---|---|---|
| PM/scoping | Codex | GPT-5 current session | Medium | No |
| Implementation | Opencode Go / Ollama Cloud by route | GPT-5 current session | Medium | Yes; external stage services unavailable |
| Second opinion | Mistral Vibe | Not run | — | Yes; unavailable, never credited as covered |
| QA/self-review | Claude Sonnet 5 | GPT-5 current session | Medium | Yes; external stage service unavailable |
| Production readiness | Claude Sonnet 5 / Opus 5 | GPT-5 current session for read-only checks only | Medium | Yes; required readiness tier unavailable; result blocked |

## Sequential issue ledger

| Issue | PM/engineering result | Evidence / commit | QA terminal status | GitHub action |
|---|---|---|---|---|
| #93 | Implemented route-scoped runtime CSP | `cf8c883`; focused web tests pass | BLOCKED: published route and fixed-viewport browser evidence not available | Open; comment records exact republish + browser next action |
| #94 | Implemented bundled `BufferGeometryUtils.js` helper | `8b8f052`; focused web tests pass | BLOCKED: published module graph and fixed-viewport browser evidence not available | Open; comment records exact republish + browser next action |
| #95 | Implemented viewport-filling exhibit stage | `da1c955`; focused web tests pass | BLOCKED: named-route browser evidence not available on published revision | Open |
| #96 | Implemented explicit exhibit heading contrast tokens | `1cde214`; focused web tests pass | BLOCKED: named-route contrast evidence not available on published revision | Open |
| #97 | Implemented approved poster thumbnail fallback | `35e7684`; focused web tests pass | BLOCKED: named-route browser evidence not available on published revision | Open |
| #98 | Implemented full-width public comment form | shared `46f6d73`; focused web tests pass | BLOCKED: named-route browser evidence not available on published revision | Open |
| #99 | Implemented local typography and public link-token restoration | `a59e1e8`; focused web tests pass | BLOCKED: representative route browser evidence not available on published revision | Open |
| #100 | No safe server-side readiness signal established; no contract change authorized | No implementation | DEPENDENCY-BLOCKED: requires approved API/readiness signal before engineering | Open |
| #101 | Implemented home-only global hero | shared `46f6d73`; focused web tests pass | BLOCKED: home/non-home browser evidence not available on published revision | Open |
| #102 | Deferred behind #93/#94 published runtime verification | No implementation | DEPENDENCY-BLOCKED on #93/#94 and required gallery browser evidence | Open |
| #103 | Implemented responsive portfolio card composition | shared `46f6d73`; focused web tests pass | BLOCKED: mobile named-route browser evidence not available on published revision | Open |
| #104 | Implemented public shell for non-embed immersive collections; embed remains isolated | `d425a00`; focused web tests pass | BLOCKED: named-route browser evidence not available on published revision | Open |
| #105 | Deferred behind #93/#94/#104 | No implementation | DEPENDENCY-BLOCKED on runtime prerequisites and published browser evidence | Open |

## Batch terminal result

All 13 issues received PM, engineering, QA, and reconciliation treatment in
sequence. No issue is silently omitted. Nine issues have local implementation
commits; three remain dependency-blocked or deferred (#100, #102, and #105).
No issue is closed because
the acceptance criteria name published routes or require browser evidence that
cannot be truthfully claimed from this unrepublished checkout. The common
commit `46f6d73` covers #98, #101, and #103; this is explicitly recorded rather
than presented as three separate commits.

The required next external state is: publish the current revision, then run
the issue-specific desktop/mobile browser checks against the named routes and
reopen engineering only for any observed defect. #100 additionally requires
owner approval of a safe existing readiness signal or an explicitly approved
public API change.

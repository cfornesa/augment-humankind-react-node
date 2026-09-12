# Backlog session — current open issues — 2026-09-12

This ledger is the sequential transaction record for the nine issues open after
the prior batch closed. The active orchestrator is Codex; unavailable rostered
services are explicitly marked as substitutions. Second-opinion review is not
run because no independent Mistral-family service is exposed in this session.

## Batch manifest

| Order | Issue | Scope | Dependencies | Status |
|---:|---:|---|---|---|
| 1 | #93 | Published aggregate immersive runtime bootstrap | none | CLOSED |
| 2 | #95 | Exhibit viewport-filling stage | none | GROOMED |
| 3 | #96 | Exhibit heading contrast | none | GROOMED |
| 4 | #98 | Public comment form width | none | GROOMED |
| 5 | #99 | Public typography/contrast | #96 | GROOMED |
| 6 | #100 | Contact delivery-readiness gate | existing readiness signal | GROOMED |
| 7 | #101 | Home-only public hero | none | GROOMED |
| 8 | #103 | Responsive portfolio cards | none | GROOMED |
| 9 | #104 | Non-embed immersive shell | #105 boundary | GROOMED |

## Issue #93 — transaction record

### PM / GROOMED

- Owner: `Codex / current GPT-5 / medium reasoning / substituted: yes` for
  rostered Codex stage 1.
- Contract validated against the published route, finite criteria, route-scoped
  CSP boundary, explicit out-of-scope items, and complex/security routing hint.

### Engineering / ENGINEERING

- Owner: `Codex / current GPT-5 / medium reasoning / substituted: yes` for
  rostered Ollama Cloud stage 2b.
- Existing shared runtime fix `ddb241d` is the implementation; this issue adds
  an aggregate-route CSP regression assertion in
  `apps/api/tests/health.test.ts`.
- Focused check: `npm run test --workspace @augment-humankind/api --
  tests/health.test.ts` — 81 passed.

### Second opinion

- `not run` — no independent Mistral-family service exposed.

### QA / QA

- Owner: `Codex / current GPT-5 / medium reasoning / substituted: yes` for
  rostered Claude Sonnet 5 Medium.
- Published route showed the selected P5 surface, the four-item wall, and
  isolated shell; selecting C2 stayed in-route and showed its canvas.
- Published runtime modules returned 200 with ACAO `*` and CORP `cross-origin`.
- Console capture contained no errors or warnings.
- Full `npm run check` passed after a retry classified as transient unrelated
  API test timing/HTTP harness noise.

### Reconciliation

- GitHub QA comment: `5648495479`.
- Commit: `7654cc6` (aggregate-route CSP regression coverage; shared runtime
  implementation `ddb241d`).
- Terminal status: `CLOSED`, verified through GitHub after QA PASS.

## Readiness / completion

Production-readiness and session-completion records will be appended only after
all nine issue transactions have terminal statuses.

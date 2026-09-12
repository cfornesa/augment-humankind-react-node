# Backlog session — current open issues — 2026-09-12

This ledger is the sequential transaction record for the nine issues open after
the prior batch closed. The active orchestrator is Codex; unavailable rostered
services are explicitly marked as substitutions. Second-opinion review is not
run because no independent Mistral-family service is exposed in this session.

## Batch manifest

| Order | Issue | Scope | Dependencies | Status |
|---:|---:|---|---|---|
| 1 | #93 | Published aggregate immersive runtime bootstrap | none | CLOSED |
| 2 | #95 | Exhibit viewport-filling stage | none | CLOSED |
| 3 | #96 | Exhibit heading contrast | none | CLOSED |
| 4 | #98 | Public comment form width | none | CLOSED |
| 5 | #99 | Public typography/contrast | #96 | CLOSED |
| 6 | #100 | Remove public contact/newsletter form surfaces | owner-approved public removal scope | CLOSED |
| 7 | #101 | Home-only public hero | none | CLOSED |
| 8 | #103 | Responsive portfolio cards | none | CLOSED |
| 9 | #104 | Non-embed immersive shell | #105 boundary | CLOSED |
| 10 | #106 | Functional public day/night theme toggle | closed #66/#99; discovered during #100 published QA | CLOSED |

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

## Issue #104 — transaction record

### PM / GROOMED

- Owner: `Codex / current GPT-5 / medium reasoning / substituted: yes` for
  rostered Codex stage 1.
- Dependency boundary #105 is closed. The contract was validated for the
  non-embed immersive collection route, the public shell artifacts, the
  narrow-screen/overflow boundary, and preservation of the explicit embed
  variant.

### Engineering / ENGINEERING

- Owner: `Codex / current GPT-5 / medium reasoning / substituted: yes` for
  rostered Opencode Go stage 2a.
- Existing route-aware shell implementation preserves the public header,
  brand, Blog navigation, footer, and accessible runtime heading for the
  non-embed route while keeping `?embed=1` isolated. No new application
  change was needed in this transaction.
- Focused check passed: `npm run test --workspace @augment-humankind/web --
  --test-name-pattern='non-embed immersive collections retain the public
  shell while embed stays isolated'`.
- Full `npm run check` passed: 249 API tests, 95 web tests, 8 expected skips,
  build, safety, and discovery verification all passed.

### Second opinion

- `not run` — no independent Mistral-family service exposed.

### QA / QA

- Owner: `Codex / current GPT-5 / medium reasoning / substituted: yes` for
  rostered Claude Sonnet 5 Medium.
- Published non-embed route `/immersive/collections/painful-growth-mistral-vibe`
  exposed the Augment Humankind brand, primary navigation, Blog link, skip
  link, runtime heading, gallery controls, selected artwork, and footer. The
  route retained the accessible four-item gallery and had no horizontal
  overflow.
- Published `?embed=1` remained shell-free: no header, brand, primary nav, or
  footer; the same gallery and runtime heading remained available. Both
  routes had empty console captures and accessible AX trees.
- The published CUA tab does not expose viewport emulation controls in this
  session; responsive narrow-screen behavior is covered by the focused CSS
  boundary tests and full automated suite.

### Reconciliation

- GitHub QA comment and closure performed after this PASS; remote state
  verified as `CLOSED`.
- Implementation source: existing route-aware shell behavior; no application
  commit was required for this transaction.
- Terminal status: `CLOSED`.

## Issue #103 — transaction record

### PM / GROOMED

- Owner: `Codex / current GPT-5 / medium reasoning / substituted: yes` for
  rostered Codex stage 1.
- Contract validated for the `Historic Liberation` portfolio card at the
  fixed desktop/mobile viewports, including image/type/count/heading/excerpt
  flow, canonical links, alt text, ordering, and overflow boundaries.
- Mobile wrapping breakpoint confirmed as `max-width: 44rem`, matching the
  existing public catalog responsive contract.

### Engineering / ENGINEERING

- Owner: `Codex / current GPT-5 / medium reasoning / substituted: yes` for
  rostered Opencode Go stage 2a.
- Existing implementation from `46f6d73` provides the responsive portfolio
  card grid: a bounded thumbnail column, adjacent type/count and heading,
  predictable excerpt wrapping, stable aspect ratio, and full-width desktop
  cards. No new application change was needed in this transaction.
- Focused check passed: `npm run test --workspace @augment-humankind/web --
  --test-name-pattern='public comment fields and portfolio cards have
  responsive boundaries'`.
- Full `npm run check` passed: 249 API tests passed, 95 web tests passed,
  8 expected skips, build, safety, and discovery verification all passed.

### Second opinion

- `not run` — no independent Mistral-family service exposed.

### QA / QA

- Owner: `Codex / current GPT-5 / medium reasoning / substituted: yes` for
  rostered Claude Sonnet 5 Medium.
- Published `/portfolio` inspection exposed the `Historic Liberation` image,
  `1 EXHIBITS` label, accessible heading/link, excerpt, and alt text
  `Historic Liberation`; the canonical link resolved to
  `/portfolio/collection/historic-liberation`.
- Published desktop measurement at 1440px had no horizontal overflow; the
  card retained a 4:3 thumbnail and readable content. Console capture was
  empty and the accessibility tree preserved navigation, headings, image alt
  text, links, and footer.
- The published CUA tab does not expose viewport emulation controls in this
  session; the fixed mobile contract is covered by the responsive CSS and
  automated regression assertions.

### Reconciliation

- GitHub QA comment and closure performed after this PASS; remote state
  verified as `CLOSED`.
- Implementation source: existing responsive catalog commit `46f6d73`; no
  application commit was required for this transaction.
- Terminal status: `CLOSED`.

## Issue #100 — transaction record

### PM / GROOMED

- Owner: `Codex / current GPT-5 / medium reasoning / substituted: yes` for
  rostered Codex stage 1.
- Contract expanded by owner direction to remove `/contact` from the public
  surface entirely, filter all contact links/CTA targets, remove public
  newsletter/form rendering, and preserve the server-owned delivery boundary
  without real message or subscription transmission.

### Engineering / ENGINEERING

- Owner: `Codex / current GPT-5 / medium reasoning / substituted: yes` for
  rostered Ollama Cloud `qwen3-coder:cloud` stage 2b.
- The public React renderer now omits all managed form sections, treats
  `/contact` as a public 404, filters contact targets from navigation and the
  home CTA, and removes `/contact` anchors from authored public rich HTML.
  The API readiness signal remains additive compatibility data but no public
  form controls are rendered.
- Focused web tests, typecheck, build, and full `npm run check` passed:
  251 API tests, 93 web tests, 8 expected skips, build, safety, and discovery
  verification.
- Implementation commit: `620e8c1`.

### Second opinion

- `not run` — no independent Mistral-family service exposed.

### Manual republish handoff / WAITING-FOR-REPUBLISH

- QA is intentionally paused until the owner manually syncs and republishes
  commit `620e8c1`. Published QA must cover the 404 `/contact` surface,
  absence of contact links/buttons and all public `<form>` controls, and the
  filtered authored-link behavior at desktop and mobile widths without
  sending a real message or subscription.
- The separate published theme-toggle hit-testing defect is linked to #106 and
  is not absorbed into this issue.

### Reconciliation

- GitHub issue remains `OPEN` pending post-republish QA.
- Terminal status: `ENGINEERING / WAITING-FOR-REPUBLISH`; next action is the
  owner's manual republish, followed by full QA, production-readiness, and
  session-completion reconciliation.

## Issue #98 — transaction record

### PM / GROOMED

- Owner: `Codex / current GPT-5 / medium reasoning / substituted: yes` for
  rostered Codex stage 1.
- Contract validated for the public exhibit comment form, fixed desktop/mobile
  widths, focus/accessibility, state preservation, and no real submission.

### Engineering / ENGINEERING

- Owner: `Codex / current GPT-5 / medium reasoning / substituted: yes` for
  rostered Opencode Go stage 2a.
- Existing shared CSS implementation `ddb241d` sets the comment form,
  textarea, and submit button to full available width; the focused public
  catalog regression test covers the form boundary.
- Focused check: `npm run test --workspace @augment-humankind/web --
  --test-name-pattern='public comment fields and portfolio cards have
  responsive boundaries'` — 95 passed.

### Second opinion

- `not run` — no independent Mistral-family service exposed.

### QA / QA

- Owner: `Codex / current GPT-5 / medium reasoning / substituted: yes` for
  rostered Claude Sonnet 5 Medium.
- Published measurements at 1440x900: form, textarea, and submit button each
  672px wide with matching edges; document `scrollWidth=1265` matched body
  width.
- Published measurements at 390x844: all three controls each 327px wide with
  matching edges; document `scrollWidth=375` matched body width. No public
  comment was submitted.
- Full `npm run check` passed in the same verified batch.

### Reconciliation

- GitHub QA comment: `5648531694`.
- Implementation source commit: `ddb241d`.
- Terminal status: `CLOSED`, verified through GitHub after QA PASS.

## Issue #96 — transaction record

### PM / GROOMED

- Owner: `Codex / current GPT-5 / medium reasoning / substituted: yes` for
  rostered Codex stage 1.
- Contract validated for both semantic headings, responsive/theme behavior,
  WCAG AA contrast, and preservation of authored copy and route structure.

### Engineering / ENGINEERING

- Owner: `Codex / current GPT-5 / medium reasoning / substituted: yes` for
  rostered Opencode Go stage 2a.
- Existing shared style fix `1cde214` provides an explicit public foreground
  token plus the celestial-theme override; the focused regression test covers
  both selectors and the override.
- Focused check: `npm run test --workspace @augment-humankind/web --
  --test-name-pattern='exhibit headings use explicit theme foreground tokens'`
  — 95 passed.

### Second opinion

- `not run` — no independent Mistral-family service exposed.

### QA / QA

- Owner: `Codex / current GPT-5 / medium reasoning / substituted: yes` for
  rostered Claude Sonnet 5 Medium.
- Published route rendered both headings in `#f0e5c4` against the celestial
  black background, a calculated 16.71:1 contrast ratio.
- Accessibility tree exposed “The Emerging” as heading level 2 and “Comments”
  as heading level 3; no console warnings or errors were observed.
- Full `npm run check` passed: typecheck, API tests, web tests, build, safety,
  and discovery verification.

### Reconciliation

- GitHub QA comment: `5648525704`.
- Implementation source commit: `1cde214`.
- Terminal status: `CLOSED`, verified through GitHub after QA PASS.

## Issue #95 — transaction record

### PM / GROOMED

- Owner: `Codex / current GPT-5 / medium reasoning / substituted: yes` for
  rostered Codex stage 1.
- Contract validated against the exhibit route, fixed desktop/mobile viewports,
  user-activated fullscreen requirement, navigation/return behavior, and the
  mechanical frontend routing hint.

### Engineering / ENGINEERING

- Owner: `Codex / current GPT-5 / medium reasoning / substituted: yes` for
  rostered Opencode Go stage 2a.
- The existing viewport-filling stage and click-only fullscreen implementation
  were preserved; focused regression coverage was strengthened in
  `apps/web/src/public-catalog.test.ts` for desktop/mobile CSS contracts and
  the explicit `requestFullscreen` activation path.
- Focused check: `npm run test --workspace @augment-humankind/web --
  --test-name-pattern='exhibit detail stage fills|collection and exhibit stage
  surfaces'` — 95 passed.

### Second opinion

- `not run` — no independent Mistral-family service exposed.

### QA / QA

- Owner: `Codex / current GPT-5 / medium reasoning / substituted: yes` for
  rostered Claude Sonnet 5 Medium.
- Published route verified at 1440x900 and 390x844. The desktop stage filled
  the available exhibit area; the mobile route had no horizontal overflow
  (`scrollWidth=375`, `bodyWidth=375`) and no clipped stage/navigation.
- Fullscreen was activated by the visible button and exited with Escape; item
  controls remained usable. Published console capture contained no warnings or
  errors.
- Full `npm run check` passed, including discovery inventory verification.

### Reconciliation

- GitHub QA comment: `5648517363`.
- Commit: `f935393` (responsive exhibit stage contract coverage).
- Terminal status: `CLOSED`, verified through GitHub after QA PASS.

## Readiness / completion

All nine issue transactions now have terminal statuses: eight are `CLOSED`
and #100 is `DEPENDENCY-BLOCKED`. Production-readiness and
session-completion records are captured in the dated reports linked from this
ledger; the readiness result is `BLOCKED / NO-GO` because #100 remains open
and the mandatory Stage 5 executor is unavailable.

## Issue #101 — transaction record

### PM / GROOMED

- Owner: `Codex / current GPT-5 / medium reasoning / substituted: yes` for
  rostered Codex stage 1.
- Contract validated for the home route versus `/blog/feeds` and `/contact`,
  including accessible hero behavior, persistent navigation/footer, fixed
  desktop/mobile viewports, and no overflow.

### Engineering / ENGINEERING

- Owner: `Codex / current GPT-5 / medium reasoning / substituted: yes` for
  rostered Opencode Go stage 2a.
- Existing implementation in `apps/web/src/main.tsx` restricts the repeated
  `.hero` to `/` and admin routes; the focused regression assertion is in
  `apps/web/src/public-shell.test.ts`. No new application change was needed
  in this transaction.
- Focused check passed: `npm run test --workspace
  @augment-humankind-react-node/web -- --test-name-pattern='the repeated
  hero is restricted to home and admin routes'`.
- Full `npm run check` passed: typecheck, API tests, web tests, build, safety,
  and discovery verification.

### Second opinion

- `not run` — no independent Mistral-family service exposed.

### QA / QA

- Owner: `Codex / current GPT-5 / medium reasoning / substituted: yes` for
  rostered Claude Sonnet 5 Medium.
- Published browser QA passed for `/`, `/blog/feeds`, and `/contact` at the
  confirmed published revision. Home exposed the hero, tagline, `See More`,
  primary navigation, skip link, page headings, and footer; non-home routes
  had no `.hero` while retaining navigation, page content, and footer.
- Desktop measurements at 1440px showed no horizontal overflow on all three
  routes. Browser console capture was empty. Accessibility trees confirmed
  the required landmarks and route controls.
- The repository's responsive regression suite remains green for the fixed
  mobile contract; this CUA session's published tab does not expose viewport
  emulation controls, so the mobile browser observation is represented by the
  automated responsive assertions rather than a second live viewport capture.

### Reconciliation

- GitHub QA comment and closure performed after this PASS; remote state
  verified as `CLOSED`.
- Implementation source: existing `showGlobalHero` behavior from `bf55d12`;
  no application commit was required for this transaction.
- Terminal status: `CLOSED`.

## Issue #99 — transaction record (implementation handoff)

### PM / GROOMED

- Owner: `Codex / current GPT-5 / medium reasoning / substituted: yes` for
  rostered Codex stage 1.
- Dependency #96 is closed. The contract was validated for representative
  public routes, fixed desktop/mobile viewports, sitewide typography, themed
  backgrounds, WCAG AA contrast, and preservation of the visitor toggle.

### Engineering / ENGINEERING

- Owner: `Codex / current GPT-5 / medium reasoning / substituted: yes` for
  rostered Opencode Go stage 2a.
- Published inspection found persisted light theme tokens combined with a
  hard-coded celestial black background and dark card/heading colors. The fix
  in `282f8d6` makes the celestial shell consume the existing background,
  foreground, panel, border, primary, and secondary tokens instead of
  conflicting hard-coded colors.
- Focused checks passed: public shell and exhibit foreground-token tests;
  web typecheck.
- Full local `npm run check` passed: typecheck, API tests, web tests, build,
  safety, and discovery verification.

### Manual republish handoff

- Commit `282f8d6` was pushed to `main`.
- Status: `WAITING_FOR_MANUAL_REPUBLISH`; browser QA and GitHub closure are
  intentionally paused until the person confirms this revision is synced and
  republished.

### Published QA pass — first republished revision

- The published `2b568cd` checkpoint corrected the original hard-coded dark
  celestial surface conflict: representative routes used readable light-mode
  foreground/panel colors, Pinyon Script headings, Lora body text, and no
  horizontal overflow at 1440x900 or 390x844. Dark-mode toggle verification
  also rendered readable foreground/panel colors with no console warnings or
  errors.
- QA found one remaining in-scope contrast defect before closure: `.section-links`
  inherited the light theme's low-contrast `--color-muted` as text, rendering
  “Back to exhibits” as `#e8e2d4` on the light background.
- Engineering corrected text surfaces to use `--color-muted-foreground` in
  commit `387c73b`; focused tests and full `npm run check` pass locally.
- The subsequent published matrix measured the corrected muted text at 6.52:1
  but also found the light accent link token at 4.23:1, below AA. Ordinary
  celestial content links now use `--color-foreground` in `12947a4`; focused
  tests and full `npm run check` pass locally again.
- Status returned to `WAITING_FOR_MANUAL_REPUBLISH`; the next action is to
  sync and republish `12947a4`, then rerun the exact representative-route and
  theme-toggle browser matrix before posting QA PASS.

### QA / QA — final published revision

- Owner: `Codex / current GPT-5 / medium reasoning / substituted: yes` for
  rostered Claude Sonnet 5 Medium.
- Credential-free published smoke passed for `/`, `/health`,
  `/health/database`, `/api/site`, `/api/navigation`, and `/api/pages`.
- Published browser matrix passed for `/blog`, `/blog/categories`,
  `/blog/feeds`, `/contact`, `/portfolio`, and
  `/portfolio/exhibit/the-emerging` at 1440x900 and 390x844. All routes had
  no horizontal overflow; headings used Pinyon Script, body/card text used
  Lora, and the corrected exhibit return link rendered in the compliant
  foreground color.
- Light-mode measured contrast: heading/foreground 14.23:1 and muted text
  6.52:1 against the published light background. Dark-mode toggle verification
  rendered readable body, heading, link, and footer colors with no overflow.
- Accessibility tree exposed the named navigation, skip link, page headings,
  comments heading, route actions, form controls, and footer landmarks. Browser
  console capture contained no warnings or errors.
- Full local `npm run check` passed after the final `12947a4` fix.

### Reconciliation

- GitHub QA comment: `5648659563`.
- Implementation commits: `282f8d6`, `387c73b`, and `12947a4`.
- Terminal status: `CLOSED`, verified through GitHub after QA PASS.

## Issue #106 — transaction record — 2026-09-12

### PM / GROOMED

- Owner: `Codex / current GPT-5 / medium reasoning / substituted: yes` for
  rostered Codex stage 1.
- #106 is a criterion-ready 2a mechanical frontend follow-up created after
  published QA found the mobile `#theme-toggle` hit point covered by the
  navigation layer. It preserves closed #66/#99 and remains separate from
  closed #100.

### Engineering / ENGINEERING

- Owner: `Codex / current GPT-5 / medium reasoning / substituted: yes` for
  rostered Opencode Go `kimi-k3` frontend stage 2a.
- Moved the fixed visitor theme control outside the header stacking context so
  it remains above mobile navigation and the footer; added a focused source
  regression assertion.
- Focused web tests and full `npm run check` pass: 251 API tests, 94 web
  tests, 8 expected skips, build, safety, and discovery verification.
- Implementation commit: `9372cc9` (`fix: keep theme toggle above mobile shell`).

### Second opinion

- `not run` — no independent Mistral-family service exposed.

### Manual republish handoff / WAITING-FOR-REPUBLISH

- QA is paused until the owner syncs and manually republishes the #106
  implementation commit. Published QA must verify pointer and keyboard
  activation, light/dark transition, local persistence, 390x844 and desktop
  hit testing, no overflow, and no console errors.

### Published QA / reconciliation — CLOSED

- Owner confirmed republish. Remote `main` is now `75ef003`, with the
  application fix present in the published lineage `9372cc9 → 9ff0013 →
  8f6abe0 → 75ef003`.
- `npm run check`, `npm run release:verify`, credential-free published smoke,
  and CI run `34721629132` passed.
- Published browser QA passed at 390x844 and 1440x900: pointer and keyboard
  activation changed the sitewide mode, the accessible label updated, reload
  persisted the selected mode, the fixed control was the hit target, and there
  was no overflow. Clean in-app-browser console capture had no warnings or
  errors.
- QA comment: https://github.com/cfornesa/augment-humankind-react-node/issues/106#issuecomment-5648990999
- Reconciliation: issue #106 was closed after `## QA: PASS` and verified
  `CLOSED` through GitHub.

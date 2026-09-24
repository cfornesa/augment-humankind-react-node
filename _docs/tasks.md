# Augment Humankind Rewrite Task Map

## Active open-issue backlog session — 2026-09-24

GitHub currently reports two open issues for this repository: #115 and #116.
The newly distilled #123 and implementation issue #119 were closed during
this session.
The previous zero-open snapshots below are historical and are superseded by
this manifest. The issues are processed one at a time in this order:

`116 → 115 → 122 → 120 → 121 → 117 → 123 → 118 → 119`

The order puts the owner-gated publication verification first, then the
real-camera evidence boundary, then the explicit rendering-engine data
contract required by the per-engine toolbar/runtime issues. #117 and #118
share exported-toolbar code, and #119 depends on the c2 interactive runtime
surface; none is started until its predecessor reaches a terminal status.

| Issue | Entry point / scope | Dependencies | Routing | Status / next action |
|---|---|---|---|---|
| [#116](https://github.com/cfornesa/augment-humankind-react-node/issues/116) | Publish and live-verify the #107–#114 camera, steering, header, and ZIP batch | #107–#114 closed | verification-only; no engineering | BLOCKED / OWNER-ACTION; live regular/immersive camera relay, active steering, lost-hand fallback, and published numeric Reset telemetry are evidenced; fixed-viewport owner matrix remains incomplete while #115 needs numeric hand-delta evidence |
| [#115](https://github.com/cfornesa/augment-humankind-react-node/issues/115) | Real-camera hand pose-change evidence on regular and immersive A-Frame routes | #108/#109 closed | stage 4; stage 2b only if pose delta fails | BLOCKED / OWNER-ACTION; active steering, lost-hand fallback, visible reset change, and published numeric Reset telemetry are evidenced on immersive; authoritative numeric runtime hand pose delta remains unobserved |
| [#122](https://github.com/cfornesa/augment-humankind-react-node/issues/122) | Explicit rendering-engine association, legacy inference, exports/runtimes | none | stage 2b complex | CLOSED; QA PASS on 04c7fea and published smoke evidence |
| [#120](https://github.com/cfornesa/augment-humankind-react-node/issues/120) | Regular `/pieces/:id` per-engine toolbar set and capability gating | #122 | stage 2a mechanical | CLOSED; QA PASS and published smoke evidence |
| [#121](https://github.com/cfornesa/augment-humankind-react-node/issues/121) | Immersive/embed per-engine toolbar set, framing, navigation, reset | #120 | stage 2a; escalate if runtime framing changes | CLOSED; QA PASS and published Chrome evidence |
| [#117](https://github.com/cfornesa/augment-humankind-react-node/issues/117) | Full and Non-Camera ZIP icon-only toolbar and labels | #120 toolbar contract | stage 2b complex export runtime | CLOSED; QA PASS and published ZIP smoke evidence |
| [#123](https://github.com/cfornesa/augment-humankind-react-node/issues/123) | Public piece ZIP download returns a valid archive instead of HTTP 500 | blocks #118 live ZIP verification | stage 2b complex export diagnosis | CLOSED; QA PASS on 2ce9673/e7c2605 and published valid ZIP evidence |
| [#118](https://github.com/cfornesa/augment-humankind-react-node/issues/118) | ZIP Guide dialog and Reset view independent of steering | #117 styling boundary; #123 live archive verification | stage 2b complex | CLOSED; QA PASS on 8e9aeb6 and published Chrome/ZIP evidence |
| [#119](https://github.com/cfornesa/augment-humankind-react-node/issues/119) | Session-only C2 interactive draw/erase/undo toolset on regular, immersive, ZIP | #117 toolbar/export boundary | stage 2b complex runtime bridge | CLOSED; QA PASS on 64b474f and published regular/immersive/mobile/ZIP evidence |

Distillation evidence: GitHub issue bodies were re-read in Chrome on
2026-09-24; #123 was created after the public `/pieces/122/download` endpoint
returned HTTP 500 during #118 QA and no duplicate issue was found. It was
fixed by runtime asset resolution plus ZIP compression, then closed after
both public download variants returned valid 200 archives. The current
checkout tracks `origin/main`; published credential-free smoke passed against
`https://augmenthumankind.com`. Closed issues remain immutable. Any new gap
outside these contracts must be deduplicated and linked before implementation.

## Active open-issue backlog session — 2026-09-12

Remote `main` and the local checkout are synchronized at `75ef003`. The
current open GitHub issues were processed sequentially in this order:

`93 → 95 → 96 → 98 → 99 → 100 → 101 → 103 → 104 → 106`

The criterion-ready manifest, duplicate report, dependency rationale, and
provenance baseline are recorded in `docs/task-distillation.md`. Each issue
received PM grooming, an issue-scoped engineering result, focused/full checks,
QA, GitHub reconciliation, and one terminal status before the next issue began.
Current states: #93, #95, #96, #98, #99, #100, #101, #103, #104, and #106
are `CLOSED`; #102 and #105 remain closed from the preceding checkpoint.
There are no open GitHub issues.

The owner has approved GPT-5.6 Luna at Medium and Claude Sonnet 5 at their
documented effort as project execution choices for every stage. Actual model
and substitution provenance remains mandatory; the readiness report must label
any Luna Stage 5 run as an owner-authorized exception.

## Proposed corrective follow-up — 2026-09-12

- [#106](https://github.com/cfornesa/augment-humankind-react-node/issues/106)
  `[FP-39] Restore functional public day/night theme toggle` — `CLOSED`.
  Published QA found the enabled lower-right `#theme-toggle` hit point is
  covered by the footer because the control is inside a lower stacking context.
  Scope was limited to pointer/keyboard activation, sitewide light/dark
  application, local persistence, and responsive/browser evidence. It is
  linked to closed #66/#99 and was explicitly out of scope for #100. Published
  QA passed and the issue was reconciled closed after republish.

## Active four-issue transaction — 2026-09-12

The republished remote state was fetched and merged locally as `733715f`.
The current scoped transaction is #94 → #102 → #105, with #97 handled as an
independent branch between the runtime prerequisites and collection work.
Local implementation commits are `c53e6a7` (#94), `c325c62` (#97),
`3d708d3` (#102/#105 ordered composition), `57d46e1` (#102/#105 actual
Three.js wall scene), `e555805` (#97 preview projection), and `ddb241d`
(shared runtime CSP fallback). All four issues
have updated criterion-ready GitHub bodies and a `## QA: PASS (local)` comment.

The repository-wide `npm run check` and `npm run release:verify` gates pass.
Published fad984f verified the wall/module graph, normal-route P5/C2/Three.js/
SVG selection, isolated Three.js runtime, and approved #97 `/media/144`
preview. All four issues are now closed after published QA.

Session completion and production-readiness reconciliation are complete.

## Current open GitHub backlog — 2026-09-11

GitHub reconciliation supersedes the older zero-open snapshot below: issues
[#93](https://github.com/cfornesa/augment-humankind-react-node/issues/93)
through [#105](https://github.com/cfornesa/augment-humankind-react-node/issues/105)
are open and are the active sequential batch. The criterion-ready manifest,
dependency order, duplicate report, and provenance baseline are recorded in
`docs/task-distillation.md`. Process them one at a time in this order:

`93 → 94 → 95 → 96 → 97 → 98 → 99 → 100 → 101 → 102 → 103 → 104 → 105`.

Each entry must reach `completed`, `blocked`, `dependency-blocked`, or
`handed-off` with a commit, focused/full checks, QA verdict, evidence boundary,
GitHub comment, owner, and exact next action before the next issue starts.

## Full open-backlog QA sweep — 2026-09-08

Ran `qa-self-review` against every open issue in the repository in one
session, using a shared disposable local PostgreSQL database and real browser
verification (not just source review) for every leaf issue. This is QA
evidence only — see "Next action" per issue below for what remains before any
of the FAILs can close. Not a reconciliation of terminal status.

| Issue | Verdict | Key finding |
|---|---|---|
| [#82](https://github.com/cfornesa/augment-humankind-react-node/issues/82) | `PASS` | Migration splitter fix (`c12f57f`) verified: exact repro succeeds, idempotent replay, 4 adversarial comment/quote cases traced correct, full `npm run check` green. |
| [#74](https://github.com/cfornesa/augment-humankind-react-node/issues/74) | **FAIL** | Severe, currently-live defect: `runPieceCode()` runs piece JS via `new Function()`, so standard global-mode `function setup(){}`/`function draw(){}` p5 code never attaches to `window`; `bootP5()` only handles instance mode (`window.sketch`), so **no p5 piece using the standard authoring convention can ever render** — confirmed live and confirmed byte-identical between this checkout and the deployed `piece-runtime.js`. |
| [#72](https://github.com/cfornesa/augment-humankind-react-node/issues/72) | **FAIL** | Section order and excerpt-bounding both correctly match `legacy/public/app/views/portfolio/gallery.php`. Missing-thumbnail case has no placeholder (PHP always renders `.collection-thumb-placeholder`; React renders nothing), breaking the "stable thumbnail geometry" criterion. |
| [#73](https://github.com/cfornesa/augment-humankind-react-node/issues/73) | **FAIL** | Return-navigation link renders *after* the `<h1>` title on both exhibit and collection detail routes — inverted from `legacy/.../exhibit.php`'s explicit `work-back` (before) → `work-title` (after) order and from this issue's own stated criterion. Media-before-text ordering is otherwise correct. |
| [#75](https://github.com/cfornesa/augment-humankind-react-node/issues/75) | **FAIL** | `/immersive/pieces/:id` and `/embed/pieces/:id` both leak a "Site content"/"Published pages" catch-all block alongside the runtime. Root cause: the catch-all's route-exclusion guard in `apps/web/src/main.tsx` omits the runtime/isolated-route flags. |
| [#76](https://github.com/cfornesa/augment-humankind-react-node/issues/76) | **FAIL** | Two defects: (a) `/immersive/collections/:slug` is broken outright for native/exhibit collections — queries `/api/collections/:slug` (platform collections only) instead of `/api/exhibit-collections/:slug`, confirmed via a live `404`; (b) `/immersive/exhibits/:slug` shares #75's "Site content" leak. |
| [#66](https://github.com/cfornesa/augment-humankind-react-node/issues/66) | `PASS` (partial) | Single visitor theme icon (no pills) and footer structure both verified correct against PHP. Full color/token-level and "artwork-card link tokens" comparison not done this pass — narrower certification than full visual parity. |
| [#77](https://github.com/cfornesa/augment-humankind-react-node/issues/77) | `PASS` | Rightmost account menu, session-aware photo fallback, Profile/Account settings/Sign out actions, and correct anonymous-state fallback (`Sign in to your account`) all verified live. Was merged with no prior QA comment (reconciliation gap from earlier grooming) — this closes that gap. |
| [#65](https://github.com/cfornesa/augment-humankind-react-node/issues/65), [#69](https://github.com/cfornesa/augment-humankind-react-node/issues/69), [#70](https://github.com/cfornesa/augment-humankind-react-node/issues/70), [#71](https://github.com/cfornesa/augment-humankind-react-node/issues/71) | N/A | Pure tracking issues, no acceptance criteria of their own; noted on each that they close only after their children terminal-close. |

Five real, reproducible, source-traced defects (#72, #73, #74, #75, #76) are
now returned to implementation, each with an exact root cause and file/line
pointer in its own QA comment — not vague findings. #74 in particular affects
every existing p5-engine piece in the live database and should be treated as
the highest priority of this batch. #66 and #77 are ready for closure; #82
was already reconciled separately (see below). No issue in the open backlog
was skipped or left unQA'd.

## Fix batch re-verification — 2026-09-08

Commit `34f0bc2` fixed all five defects from the sweep above. Re-ran
`qa-self-review` against the fix on a fresh disposable database with real
browser navigation.

| Issue | Verdict | Result |
|---|---|---|
| [#72](https://github.com/cfornesa/augment-humankind-react-node/issues/72) | `PASS` | `GalleryThumbnail` placeholder confirmed live (3/3 seeded thumbnail-less items rendered a geometry-reserving placeholder). |
| [#73](https://github.com/cfornesa/augment-humankind-react-node/issues/73) | `PASS` | Return-nav now precedes the title on both exhibit and collection detail routes, confirmed via DOM order. |
| [#75](https://github.com/cfornesa/augment-humankind-react-node/issues/75) | `PASS` | "Site content" leak confirmed gone from `/immersive/pieces/1`. |
| [#76](https://github.com/cfornesa/augment-humankind-react-node/issues/76) | `PASS` | Native collection immersive route confirmed working (`/api/collections/:slug` 404 → `/api/exhibit-collections/:slug` 200 fallback, traced via network log); exhibit immersive leak confirmed gone. |
| [#74](https://github.com/cfornesa/augment-humankind-react-node/issues/74) | `PASS` | The eval-scoping + p5-global-mode fix initially could not be confirmed rendering through this session's own browser-automation tool — its sandboxed iframe failed to load the cross-origin script from `localhost` for reasons specific to that tool, not the app. Re-tested with a genuinely different engine (real Chrome via the Claude-in-Chrome extension) against the same local dev server: the piece renders correctly (a real, stable ellipse), confirming the fix works end to end. |

`npm run typecheck` clean, `npm run test` 247/255 API + 63/63 web (8 new
regression tests) for the whole batch.

All 5 of 5 are ready for closure. Three.js/SVG/custom engines and a real
production-URL check remain uncovered (p5-only, local-only verification) —
noted as a standing gap, not a new one.

## Production-readiness gate and reconciliation — 2026-09-08 (batch CLOSED)

Ran `production-readiness` (Claude Sonnet 5, substituting for the
rostered-but-unmodified Opus-5 requirement per the owner's `991fad4`
amendment to `HANDOFF-CONTRACT.md`, flagged not silent). Finding: local/
approved-browser evidence is solid for the whole batch, but **no commit
since `60243e4` (the last `Published your App` marker, right after `01e35b2`)
is confirmed republished** — `7315493` (#57), `c12f57f` (#82), and `34f0bc2`
(#72/#73/#74/#75/#76) all postdate the last confirmed publish. Production
readiness: **NO-GO** on that one gap; local/code readiness: **GO**.

Reconciled everything not blocked by the publish gap:

| Issue | Terminal status | Basis |
|---|---|---|
| #72, #73, #75, #76, #74, #82, #77, #66 | **CLOSED** | Each reached `## QA: PASS` this session (see tables above); closing comments posted noting production republish is still unconfirmed. |
| #69, #70, #71 | **CLOSED** | Tracking issues; all children closed, per each issue's own stated evidence rule. |
| #65 | **left OPEN**, not closed | Its own program-acceptance bar is broader than what was verified — "reconciled with PHP desktop/mobile screenshots" (this session used DOM-order/accessibility-tree comparison against the actual legacy PHP source, not systematic screenshot capture, due to a Browser-pane display limitation mid-session) and "No public route... left unverified" (verification was targeted per child issue, not an exhaustive site-wide audit). Per the production-readiness gate's own rule against making a broad parent silently absorb child work, this was left for the owner's judgment rather than closed. Status comment posted on the issue explaining exactly why. |

Open backlog after this session: **#65 only.**

Next action: owner republishes `main`; then a live-URL check (prioritize #74,
the one with confirmed current production impact, plus the #75/#76 isolated-
route leaks) closes the publication gap.

## #65 real-PHP-reference comparison — 2026-09-08

At the owner's direction, ran the actual legacy PHP application
(`~/Code/augment-humankind`) locally against its real, live production
content (read-only: no forms submitted, no admin actions, no writes; the
local server was stopped immediately after) and directly compared it to the
React rewrite's already-fixed behavior — closing the "not screenshot-verified
against PHP" gap from the previous entry.

Confirmed matching against real production content, not just static source:
- **#72's section order** — `/portfolio` on the real PHP site: Exhibit
  collections → Exhibits → Platform collections → Art pieces, exact match.
- **#73's return-nav ordering** — `/portfolio/exhibit/the-emerging` on the
  real PHP site places `← Return to exhibits` before the `<h1>` in the DOM,
  exact match (confirmed via accessibility tree).
- **#74's stage-before-metadata ordering** — `/pieces/123` ("Beating HeART",
  the exact reference piece this issue's own text names) on the real PHP
  site: title/description → runtime stage+controls → current-version context
  → Versions history, exact match.
- Responsive: no horizontal overflow at 375px on the exhibit detail page,
  matching the React app.

Not covered this pass: platform-collection/art-media-category routes,
isolated immersive/embed routes compared side-by-side with PHP, and no
saved screenshot image artifacts (compared live in-session instead). Posted
to #65; recommendation given (this substantially closes the evidence gap;
remaining uncovered routes weren't touched by this session's fixes, so carry
no regression risk) but the closure decision remains the owner's.

**Owner confirmed closure. #65 is CLOSED.**

## Backlog status: zero open issues (2026-09-08)

Every issue discovered or touched this session — #56, #57, #65, #66, #69,
#70, #71, #72, #73, #74, #75, #76, #82 — is now closed. `gh issue list
--state open` returns zero results.

The one standing action item, unchanged from the production-readiness gate
above: **no commit since `60243e4` is confirmed republished.** `7315493`
(#57), `c12f57f` (#82), and `34f0bc2` (#72/#73/#74/#75/#76) are on `main` and
locally/browser-verified (plus, for #72/#73/#74, verified again against the
real production PHP reference) but not yet confirmed live. This is the only
remaining gap in this project's backlog. Once republished, prioritize a live
check of #74 (confirmed current production impact — every existing p5 piece
fails to render on the unpatched build) and the #75/#76 isolated-route leaks.

## Post-republish production verification — 2026-09-08 (gap closed)

Owner confirmed a successful republish (`main` at `fe06704`). Ran
`post-publishing`: credential-free smoke check green (`/`, `/health`,
`/health/database`, `/api/site`, `/api/navigation`, `/api/pages` all `200`);
confirmed `https://augmenthumankind.com/piece-runtime/piece-runtime.js` is
byte-identical to the local fixed source, proving the republish genuinely
picked up `34f0bc2` and not a stale build.

Live-URL checks (anonymous, read-only) against real production content for
every criterion the batch fixed:
- **#74** — `/pieces/105` and `/pieces/96` (real p5 pieces) both render
  actual visible canvas content on production. (One early check misread a
  blank screenshot as a failure — traced to a Browser-pane viewport-sizing
  artifact of the verification tool itself, resolved by explicitly resizing
  before capturing; re-confirmed correct on both pieces afterward.)
- **#75** — `/immersive/pieces/96` on production: no "Site content" leak.
- **#76** — `/immersive/collections/historic-liberation` (a real native
  collection) on production: renders correctly, no 404, no leak.
- **#72** — `/portfolio` on production: at least one real thumbnail-less
  item renders the geometry-reserving placeholder (1 of 11 cards).
- **#73** — `/portfolio/exhibit/reclaiming-my-narrative` on production:
  return navigation renders before the title.

All five confirmed live. Evidence posted to each issue.
**No remaining gaps in this project's backlog.**

## Authenticated authoring-loop task distillation — 2026-09-08 (CLOSED 2026-09-08)

The complete authenticated artwork authoring loop (row 8 of the prior
criterion-ready manifest, below) reached `## QA: PASS` on both issues this
session and is closed as of 2026-09-08 after the owner's republish and
re-verification against the republished build.

| Order | Issue | Complete scope and acceptance gate | Terminal status | QA evidence |
|---|---|---|---|---|
| 1 | [#56](https://github.com/cfornesa/augment-humankind-react-node/issues/56) | Selected-version loading, scoped generate/refine (visual/audio/combined), plan/diff/before-after sandboxed preview review workflow, atomic accept/reject with stale-base-version protection, recoverable draft attempts, no fabricated provenance. | **CLOSED** | Two rounds of `## QA: FAIL` against a live disposable-PostgreSQL + deterministic-AI-double stack found and the owner fixed three defects (`GET /admin/pieces/templates` shadowed by `GET /admin/pieces/:id`; the proposal review panel wiped by a CSRF-rotation-triggered reset effect; `prompt` provenance fabricated from the piece title, later a residual "Agentic edit" literal on accept). Commits `d8f9c23`, `01e35b2`. Full matrix re-verified live post-fix: `## QA: PASS`. |
| 2 | [#57](https://github.com/cfornesa/augment-humankind-react-node/issues/57) | Bounded plan/prepare/validate orchestration for piece creation and targeted layer edits, server-owned forbidden-operation allowlist, visible budget, targeted-edit preservation of unrelated regions, proposal-bound approval with stale/tampered rejection, atomic recoverable versions with a visible restore action, one reused orchestration boundary. | **CLOSED** | Dependency-blocked by #56 until this session; first independent QA pass found two gaps (new-piece approval wasn't atomic — required a second unprotected manual save; no dedicated undo/restore control despite the atomic `setCurrentArtPieceVersion` primitive existing and being unit-tested) — `## QA: FAIL`. Fixed in commit `7315493`. Re-verified live post-fix, including the draft-attempt restore guard (`409 draft_attempt`): `## QA: PASS`. |

Evidence boundary carried forward on both: no browser-automation harness
exists in this repository, so this session's manual Chrome-pane QA against a
disposable local PostgreSQL database and a deterministic AI provider double is
the actual browser evidence (not Playwright/CI). Budget/payload-size and
canvas-engine-HTML-mutation guards on #57 have genuine unit-test coverage but
were not additionally reproduced live; this does not block closure since the
core plan→prepare→validate→approve/reject workflow — including both issues'
distinguishing features — is fully verified live end to end. A route-ordering
infrastructure defect found while provisioning the disposable database for
this work (`scripts/migrate-local-db.mjs`'s statement splitter breaks on a SQL
line comment containing a semicolon) does not block either issue and is
tracked separately as #82.

## Production public-route task distillation — 2026-09-07 (CLOSED 2026-09-08)

Visible Chrome and read-only production API inspection added three unique
corrective issues without changing application code, tests, legacy source, or
production data. All three reached `## QA: PASS` and are closed as of
2026-09-08 after the owner's Replit republish and published-browser
verification.

| Order | Issue | Complete scope and acceptance gate | Terminal status | QA evidence |
|---|---|---|---|---|
| 1 | [#79](https://github.com/cfornesa/augment-humankind-react-node/issues/79) | `/bio` applies its stored title, description, Open Graph title/description/image, removes stale route metadata on navigation, and preserves one safe canonical link. | **CLOSED** | Local tests + independent live Chrome QA at `https://augmenthumankind.com/bio` (1440×900, 390×844) and the `/bio`→`/contact` transition. PASS. |
| 2 | [#80](https://github.com/cfornesa/augment-humankind-react-node/issues/80) | Preserve ordered form-option machine values and labels through legacy/PostgreSQL parity, repository/public/admin APIs, and select submission validation. | **CLOSED** | Independent disposable-PostgreSQL round trip (separate database, migrated, dropped) plus full API/parity suite. PASS. No browser dependency. |
| 3 | [#81](https://github.com/cfornesa/augment-humankind-react-node/issues/81) | `/contact` renders the five labelled inquiry choices and a truthful unavailable state for zero valid options, with keyboard/mobile browser evidence and no real message transmission. | **CLOSED** | QA found and returned a real defect (`role="status"` instead of `role="alert"`; submit button not disabled for a dead required select) — fixed in `4e3c94b`, re-verified locally and against live Chrome (five labelled options, full keyboard path, no overflow/console errors at both viewports). PASS. |

Duplicate/coverage reconciliation: #79 is later corrective evidence, not a
reopen of closed #24. #80/#81 are later corrective evidence, not a reopen of
closed #21/#62. The initial loading shell, shared visual/footer/navigation
gaps, catalog/detail/runtime defects, and isolated-route leakage remain covered
by #72-#76 and #66. Authenticated account/authoring verification remains #77
and #56/#57. Real SMTP submission was not attempted and produces no new issue.
One non-blocking follow-up remains open in the #81 QA comment: no automated
test is specifically scoped to a `FormSection` API-failure response — small
enough to fold into a future touch of `apps/web/src/main.tsx`, not filed as a
separate issue.
Full manifest, blocker triage, routing, evidence boundaries, and provenance are
in `docs/task-distillation.md`. Commits: `cec647b`, `74b1fc8`, `036f240`,
`4c1cf93`, `4e3c94b`, `65128a1`.

## Task-distillation manifest — 2026-09-07

## Criterion-ready atomic handoff — current goal

| Order | Issue | Complete scope and acceptance gate | Evidence / dependency | Next action |
|---|---|---|---|---|
| 1 | [#72](https://github.com/cfornesa/augment-humankind-react-node/issues/72) | Portfolio, pieces, exhibits, exhibit collections, platform collections, and art-media listings use real CMS records, thumbnail-led cards, bounded excerpts, canonical links, progressive/gallery navigation, truthful loading/empty/error states, and responsive keyboard behavior. | Exact collection URL eventually hydrates four items, but initially exposes a Blog-only loading shell; PHP uses compact thumbnail/excerpt cards. | PM groom the complete listing matrix; engineer; browser QA at desktop/320/375/390px. |
| 2 | [#73](https://github.com/cfornesa/augment-humankind-react-node/issues/73) | Collection/exhibit detail pages use PHP ordering: return navigation, title/metadata, media/thumbnail surface, concise context, then long detail text; supported actions/comments remain functional. | React The Emerging places long text before the carousel; PHP shows the embedded artwork first. | PM groom detail ordering and populated/empty/error states. |
| 3 | [#74](https://github.com/cfornesa/augment-humankind-react-node/issues/74) | Ordinary piece runtime produces a real canvas/scene; readiness requires inner runtime evidence; controls are compact/in-stage; below-stage Embed and Share remain secondary; redundant actions disappear; context precedes final Versions section; PHP footer remains outside the piece body. | Exact piece URL can show an empty iframe despite healthy API/assets; source marks iframe onLoad as ready too early. | PM groom runtime readiness and action/order criteria; engineer; QA DOM/canvas, console, and PHP comparison. |
| 4 | [#75](https://github.com/cfornesa/augment-humankind-react-node/issues/75) | Piece immersive/embed routes are artwork-only, viewport-safe, and use the compact in-stage control contract; iframe copy targets the embed route; no shell, Site content, footer, or self-linking detail action leaks into isolation. | Existing live/source evidence shows isolated-route shell/content leakage. | PM groom route-specific acceptance, then engineer after #74 boundary is stable. |
| 5 | [#76](https://github.com/cfornesa/augment-humankind-react-node/issues/76) | Collection/exhibit stage and media surfaces preserve React slideshow/chooser/list improvements while adding real thumbnails/media, captions, fullscreen/embed/immersive behavior, and isolated routes. | The Emerging embedded media and collection/exhibit immersive surfaces remain incomplete. | Depend on #72/#73; PM then engineer and QA media execution. |
| 6 | [#66](https://github.com/cfornesa/augment-humankind-react-node/issues/66) | Apply PHP visual tokens/layout/footer/navigation and admin-selected initial theme mode; expose only one lower-right light/dark visitor icon, never System/Light/Dark visitor pills. | Current hydrated React exposes one icon but generic footer and PHP visual differences remain; #77 owns account. | Groom shared visual baseline after route surfaces are truthful. |
| 7 | [#77](https://github.com/cfornesa/augment-humankind-react-node/issues/77) | Add the rightmost desktop Account/profile affordance, session-aware profile photo, and authenticated account actions without regressing anonymous navigation. | PHP has the account control; React shell lacks it. | PM groom against existing auth/session contract. |

Row 8 (#56 → #57, the authenticated authoring loop) reached `## QA: PASS` on
both issues and closed 2026-09-08; see the "Authenticated authoring-loop task
distillation" section at the top of this file for its evidence and commits.
It is removed from this active table rather than left listed as open.

**#77 note:** its implementation (commit `76ba632`) is already on `main`, but
the GitHub issue carries no QA comment and remains open — a reconciliation
gap noted during this session's production-readiness pass, not acted on here
since #77 was outside this session's scope.

## Current published recheck after remote deployment commit — 2026-09-07

`origin/main` advanced to `c72326d`, which changes only documentation/memory
files and no application implementation. The current published collection
again shows the fallback Blog-only/loading shell before hydrating four real
items. The piece AX tree exposes an inner A-Frame scene/image/VR control, but
the rendered screenshot still lacks a visibly usable artwork surface while the
oversized Embed/Copy embed block dominates. The outer runtime iframe has
nonzero `945×816` geometry, but that does not establish visual readiness.

The runtime acceptance for #74 must therefore prove visible artwork rendering
and in-stage interaction, not just iframe geometry, AX nodes, or successful
API/assets. The same tree still exposes View piece details, separate EMBED and
Copy embed, Versions before Current version context, and Download complete
piece. No new issue is warranted.

### Final piece action/order correction

For #74/#75, Embed and Share stay underneath the stage as compact secondary
actions. Embed is the one copy-iframe-code action; remove any separate Copy
embed button. Keep Share and make it functional with Web Share plus a copy-link
fallback. Do not promote either action into the stage toolbar or render them as
prominent primary buttons. Versions must be the final piece-content section
after all other piece content, immediately before the closing footer/page
boundary. This is a correction to the implementation interpretation, not a
new backlog item.

## Fresh Chrome/PHP parity recheck — 2026-09-07

Discovery-only evidence from the active Chrome session and the locally
launched PHP app:

- The published painful-growth collection initially shows only fallback Blog
  navigation and `Loading public content…`, then hydrates four real records
  with the preferred slideshow/chooser/list. After hydration its stage actions
  are visually oversized (`Open immersive view`, `EMBED`, `Copy embed`, and
  `Share`).
- The published `/pieces/123` screenshot has no visibly usable artwork stage
  in the viewport while the oversized `EMBED`/`Copy embed` block dominates.
  Its AX tree still exposes `View piece details`, both embed actions, Versions
  before Current version context, and `Download complete piece`. This remains
  #74/#75 implementation work.
- PHP exhibit and exhibit-collection archive routes expose search/filter
  controls, thumbnail-led cards, bounded supporting text, and complete footer
  navigation. React has populated thumbnails and bounded excerpts but omits
  the archive controls on those routes and retains the generic CMS footer.
  PHP The Emerging puts the actual embedded artwork and metadata before the
  long description; React currently puts the long description before its
  effectively empty carousel. These findings remain #72/#73/#76/#66.
- The exact published shell currently exposes only one lower-right light/dark
  icon; visitor System/Light/Dark pills were not reproduced. Preserve the
  explicit #66 rule that System is admin-selected initial mode only.
- Published and local PHP generation entry points require administrator
  authentication. Without an authenticated browser run, #56's complete
  create/generate/refine/version-review/preview/accept-reject/draft-recovery
  matrix remains unverified; #57 remains downstream.

No new issue is warranted; all findings map to existing atomic issues.

## Loading-path diagnosis — 2026-09-07

`apps/web/src/main.tsx` gates the first usable render behind one large
`Promise.all` that requests site, navigation, pages, posts, categories, every
piece, collection, native collection, exhibit, the selected record/render, and
optional comments for portfolio/detail routes. The published painful-growth
and piece-123 APIs currently return 200, so the empty/loading impression is a
progressive-loading defect rather than absent CMS data.

Route-aware hydration must render an honest loading skeleton, resolve the
primary catalog/detail payload without unrelated datasets, isolate optional
resources, and provide a bounded retry/error state for the failed resource.
#72 owns catalog/listing loading; #74 owns piece/detail runtime loading. No
new issue is warranted.

## Legacy capability crosswalk update — 2026-09-07

The read-only `legacy/public/app/router.php` comparison confirms that the
full parity boundary includes public portfolio indexes/detail routes, platform
collections, piece and collection downloads, embed/immersive routes, comments,
feeds, authentication, media delivery, and authenticated artwork authoring.
React has matching public/admin route predicates and Node API aliases; no
additional route family was discovered that warrants a new issue.

The PHP authoring contract is `/admin/pieces/generate` plus
preview/regenerate/save, `/admin/pieces/refine-ai`, piece create/edit,
thumbnail/status/delete, and version create/edit/delete/set-current/fork.
These remain #56's complete acceptance matrix. Endpoint presence is not
authenticated browser proof; #56 QA must exercise selected-version context,
profile/persona, preview, accept/reject, recoverable drafts, and version
history end to end. Parent issues #65/#69/#70/#71 remain tracking-only.

## Exact published URL recheck — 2026-09-07

The exact user URLs were opened without an audit query parameter. Both first
render as `Loading public content…` with only Blog in the navigation. The
collection then consistently hydrates four real CMS items with the React
slideshow, chooser, and ordered list. The piece then resolves its metadata and
outer controls, but the artwork iframe is empty: the expected inner scene and
canvas are absent from the accessibility tree while the surrounding
`Beating HeART embed` container remains. This confirms #74's runtime failure
as an implementation defect rather than a data-only or query-string issue.

The exact-route evidence does not change the visual/action requirements: the
stage must become visibly usable, compact PHP-equivalent controls must remain
inside it, Embed and Share must remain compact actions below it, redundant
outer actions must be removed, and Versions must be the final piece-content
section after the other content. No new issue is warranted.

Credential-free runtime diagnostics strengthen the #74 boundary: the
published render API returns the expected A-Frame HTML, generated code, and
two media records, and the published runtime assets all return JavaScript
200s. The browser still exposes no inner scene/canvas. QA must inspect iframe
DOM/canvas readiness and runtime error messages rather than treating API or
asset HTTP success as proof that the artwork works.

Source tracing identifies the specific readiness risk: `RuntimePieceFrame`
marks the iframe ready on its generic `onLoad`, while the runtime startup
message is emitted before A-Frame has necessarily created a canvas. A blank
scene can therefore remain visible as a nominally loaded stage. #74's engineer
acceptance must require inner scene/canvas readiness, bounded startup timeout,
and visible runtime diagnostics/fallback when the artwork never renders.

## Current live PHP/React audit — 2026-09-07

Fresh Chrome sessions were opened for the published React routes and the
locally launched PHP reference. The published collection and piece initially
render a loading shell whose only hydrated navigation link is Blog; after the
API resolves, the collection hydrates four real CMS pieces and the piece
hydrates a live A-Frame stage. Therefore the user's “nothing real/glitching”
report is not dismissed: it is an observable loading/runtime failure mode that
needs truthful, recoverable loading/error behavior and a runtime console check.
It is covered by #72 and #74, not a new data issue.

The PHP piece AX tree orders heading/description → stage controls and artwork
→ one Embed disclosure → Prompt/context → Versions → full footer. React
currently exposes heading/description → stage → self-linking View piece
details → EMBED plus Copy embed → Versions → current-version context → a
duplicate download action → generic database footer. This is a direct
#74/#66 acceptance correction: keep compact Embed and Share below the stage,
remove only redundant duplicate actions, place Versions after all other piece
content, and restore the PHP footer content/navigation.

The PHP exhibit detail renders return navigation, title/year, and the actual
embedded The Emerging media surface before its contextual text. React renders
the full description before its carousel and its carousel currently exposes
only a title/caption/empty-looking embedded surface. This remains #73/#76.
React exhibit listings expose two image nodes and bounded excerpts; exhibit
collections expose one thumbnail and bounded excerpts for the first record but
no thumbnail for the second. The PHP reference uses thumbnail-led cards with
short supporting text. Keep the preferred React gallery enhancements while
finishing #72's complete listing/card matrix.

The current published shell exposes only the lower-right light/dark icon after
hydration; visitor System/Light/Dark pills were not reproduced in this audit.
The initial Blog-only shell, missing PHP footer/account affordance, and
session-aware profile control remain shared-shell work under #66/#77. The
authenticated PHP generation/refinement/review loop remains unverified and is
still owned by #56, with #57 downstream.

No new GitHub issue is warranted. The complete actionable manifest is #72,
#73, #74, #75, #76, #66, #77, #56, and #57; the parent issues remain tracking
only.

## Post-publish verification — c63ffc0 — 2026-09-07

The user confirmed republishing, and `PUBLISHED_APP_URL=https://augmenthumankind.com npm run smoke:published` passed: the origin, health, database health, site, navigation, and pages probes all returned successfully. Fresh Chrome inspection of the published `?audit=c63ffc0` routes confirms that the catalog-card change is live: the collection has four CMS-backed items, thumbnails, slideshow/chooser/list content, and the compact theme control.

The same inspection confirms that the piece-surface work remains open: `/pieces/123` still shows outer `View piece details`, in-stage controls, below-stage `EMBED` plus `Copy embed`, versions, current-version context, and `Download complete piece`. This is useful evidence for #74/#75, but it does not authorize changing the newly corrected action/order requirements. The latest user correction remains authoritative: retain compact Embed and Share below the stage, remove only redundant duplicate actions, and place versions as the final content section after the other piece content.

No new issue is warranted. Existing #74 owns ordinary piece composition/runtime controls and #75 owns isolated immersive/embed composition.

## Latest user correction — piece action and version ordering — 2026-09-07

The piece action row must remain below the stage and visually secondary: retain
one functional Embed/copy-embed action and the functional Share action. Do not
promote either into a large panel or place them above the stage. Versions must
be the final piece-content section beneath the other piece content, immediately
before the surrounding page/footer boundary. This clarification refines #74/#75
and remains out of the active #72 catalog issue.

Fresh PHP browser evidence confirms the required piece order as title/
description → stage/in-stage controls → one below-stage Embed action →
Prompt/context → Versions → footer. The published React piece still differs
with a self-linking detail action, separate Copy embed, missing Share, duplicate
download/current-version content, and different context/version composition.
Reuse #73/#74/#75/#66; do not create a duplicate issue. The published React
collection now exposes four real items and its slideshow, but published
verification of pushed commit `944437e` remains unavailable until explicit
manual republish confirmation; the current artifact's missing archive filters
is deployment-boundary evidence, not QA for that commit.

The previous implementation interpretation was incorrect and is superseded by
this requirement. The piece surface keeps both Embed and Share beneath the
stage as compact, secondary actions. Embed remains the copy-embed-code action;
Share remains functional with Web Share plus a copy fallback. Neither action
belongs in the stage toolbar or as a prominent primary control, and neither is
removed. Redundant actions such as Open immersive view, separate Copy embed,
Download complete piece, and a self-linking View piece details action remain
out of scope for the final outer action row because their capabilities are
already represented by the stage or Embed behavior.

Version history belongs after the rest of the piece content as the final
content section before the page's closing boundary/footer. It must not appear
above the heading, description, stage, or other piece content. This is a
correction to the ordering language in #74/#75 and must be included in PM,
implementation, and QA acceptance criteria. No duplicate issue is warranted.

## Current Chrome reconciliation — 2026-09-07

Fresh Chrome inspection of the currently published public artifact confirms
that the distillation remains actionable. The collection route now hydrates
four real CMS pieces and retains the preferred slideshow plus ordered list;
the earlier empty-data symptom was not reproduced in this audit. The piece
route still exposes `View piece details`, outer `Open immersive view`,
`EMBED`, `Copy embed`, `Share`, and `Download complete piece` actions in
addition to the stage controls, while the PHP reference keeps the stage
first and uses a single Embed action around the stage. The React stage also
uses text-labelled controls where the PHP reference uses compact icon
controls. These observations remain implementation work under #74/#75 and
#66; they are not evidence that the unpublished `45e71d8` revision is live.

The issue tracker was rechecked during this audit: #72, #73, #74, #75,
#76, #77, and #66 remain open, as do their parent issues and #56/#57. No
new issue is warranted because each current finding maps to an existing
atomic issue. No application code or tests were changed.

The read-only PHP comparison identifies
`legacy/public/app/helpers/immersive-chrome.php` as the authoritative source
for the runtime interaction contract: compact icon toolbar, download menu,
sound/piece-controls panel, camera/microphone controls, hand guide, VR link,
and fullscreen control. React should adapt this contract into React-owned
components with accessible labels; `legacy/` remains read-only.

Runtime boundary check: `http://127.0.0.1:8080` is currently serving the PHP
reference directly (PHP 8.5.5). Docker Desktop is running, but `docker ps`
shows no active containers, so no container needs to be opened for the current
source comparison.

Source handoff findings: `PublicPortfolio` has an early `pieceRoute` return
and a second, unreachable legacy `pieceRoute` branch later in the same render
expression. `RuntimePieceView` still renders a `View piece details` link in
the runtime surface, and `RuntimeCollectionView` still renders a
`View collection details` link even when isolated. These are direct #74/#75
cleanup targets; they should be resolved as part of the issue-scoped
composition work rather than through a separate duplicate task.

## User-directed full-parity distillation — 2026-09-07

This discovery pass is intentionally non-implementation. The owner clarified
that the target is an adapted React experience, not a carbon-copy PHP clone.
Existing React slideshow and ordered-list improvements remain desired. Fresh
Chrome evidence from the published React app and the locally launched PHP app
reconciles the following atomic work to existing issues:

| Issue | User-directed scope | Evidence/classification | Next action |
|---|---|---|---|
| #74 | Ordinary piece: versions below stage/embed/prompt/context; remove redundant outer immersive/copy-embed/download/detail actions; keep one Embed copy action and functional Share fallback; retain in-stage controls. | Published React `/pieces/123` still exposes redundant controls and `View piece details`; PHP confirms stage → embed → prompt → versions. Implementation-defect. | PM re-grooms #74, then engineer implements only its acceptance matrix. |
| #75 | Immersive/embed piece routes are stage-only; move fullscreen/camera/microphone/sound/motion/screenshot/download/interaction controls into compact in-stage chrome; remove Site content and detail link. | Live React `/embed/pieces/123` shows `View piece details` and Site content; `/immersive/pieces/123` shows runtime plus Site content. Implementation-defect. | PM re-grooms #75; engineer owns isolated route/control composition. |
| #66 | Adapted public shell: one lower-right light/dark icon; System admin-only; bounded thumbnails/excerpts and full-width intentional site-content cards; preserve preferred React enhancements. | Current live artifact exposes the icon only; no visitor pills reproduced. Remaining visual/card/footer/navigation styling is open. Implementation-defect. | PM/design maps user-approved tokens and representative states. |
| #72 | Portfolio/exhibit/exhibit-collection listings use real thumbnails, titles/metadata, and bounded text; no full descriptions in cards; preserve gallery enhancements. | PHP portfolio uses compact visual cards; React still has card-density/text parity gaps. Implementation-defect. | PM re-grooms listing acceptance and mobile matrix. |
| #73 | Detail pages are art-first: media/thumbnail and concise context before long descriptions; preserve full detail access. | PHP The Emerging places media before long contextual text; React needs ordering correction. Implementation-defect. | PM re-grooms detail ordering; #76 owns media execution. |
| #76 | Preserve React slideshow, chooser, keyboard/arrow navigation, and ordered list; ensure real collection/exhibit media, thumbnails, bounded text, and isolated routes. | React enhancement is preferred; media/isolated-route gaps remain. Implementation-defect. | PM/engineer after #72/#73 dependencies. |
| #56 | Full authenticated generation/refinement/selected-version review, preview, accept/reject, and recoverable failures. | Existing issue already owns the missing authoring loop. Implementation-defect. | PM maps the PHP authoring workflow to the existing API/UI contract. |

### Duplicate and blocker report

- No new GitHub issue is warranted. #74/#75 own piece controls and isolated
  routes; #66 owns shared shell/theme; #72/#73/#76 own catalog, detail, and
  collection/exhibit surfaces; #56 owns authoring.
- The “nothing real” collection symptom is not reproduced by current Chrome:
  the published route hydrates four real CMS pieces. Treat that report as a
  deployment/data verification boundary until a reproducible failure is
  captured; do not fabricate data or create a duplicate data issue.
- The piece black/glitching runtime and Site content leakage are
  implementation defects with direct browser evidence, not verification-only
  blockers.
- The manual republish gate remains a later verification boundary. This pass
  does not claim the unpublished revision is live and does not modify
  application code.

### Ordered handoff

Backlog order remains #72/#73 → #74/#75 → #76 → #66 → #56 → #57, subject to
the existing parent gates and dependencies. The next action is PM grooming of
the selected issue using the criterion-ready GitHub comments; no engineer
pass begins from this distillation alone.

## Fresh republished Chrome/PHP discrepancy update — 2026-09-07

After the user confirmed `508d51c` was republished, fresh Chrome comparison
with the launched PHP app added two criterion-level findings to the existing
manifest:

- **#66 shared visual-system scope:** React's public shell currently ends with
  the generic CMS-database footer message and lacks the PHP footer attribution
  and footer navigation content. This is shared shell parity, not a new issue.
- **#65 public art-surface scope:** React's Beating HeART stage exposes
  text-labelled controls (`Screenshot`, `Immersive / VR`, `Download`,
  `Fullscreen`, and `Interaction guide`) while PHP uses compact icon controls
  with accessible labels. The controls must retain their behavior while
  matching the PHP icon affordance and in-stage placement.

The published collection now hydrates four real CMS pieces and the published
piece now exposes a live stage in this audit, so the earlier “nothing real”
and glitch symptoms are not reproduced. Existing visual and functional parity
issues remain open under #65/#66; no duplicate issue is warranted.

The same accessibility-tree comparison shows a duplicated piece heading:
React presents the title in the detail wrapper and repeats the heading inside
the runtime surface. The description is present once but is misplaced relative
to the title/stage. The #65 composition acceptance is corrected to require one
larger outer heading, correctly positioned description text, and no repeated
runtime heading. No new issue is warranted.

## Latest post-republish distillation — 2026-09-07

The user confirmed `0d0fdba` was successfully republished. Fresh Chrome
comparison with the launched PHP reference produced this ordered update:

- **#76 remains open:** the platform collection now has a useful real-CMS
  slideshow with thumbnails, arrow/keyboard navigation, chooser tabs, and the
  ordered list below it. Preserve both views. Its immersive collection route
  still incorrectly retains the public shell and falls through into the
  portfolio page, and there is no dedicated `/embed/collections/*` route; the
  collection embed action currently points at the immersive route.
- **#66 remains open:** published portfolio card links still compute as
  browser-default blue/underlined/bold (`rgb(0, 0, 238)`), while the PHP
  artwork-card links are ivory, non-underlined, normal-weight Lora
  (`rgb(232, 221, 191)`). This is the user's reported regular-blue-link gap.
- **#74's former live failure is not reproduced:** published `/pieces/123`
  now shows a live A-Frame canvas and required controls without application
  console errors; the extension warning is non-actionable. The issue remains
  closed.
- **Theme semantics are correct in the current artifact:** only the lower-right
  light/dark icon is exposed; System remains an admin-selected initial mode,
  not a visitor-facing third button.
- **The Emerging adds two bounded findings:** PHP orders return navigation,
  title/year, and the artwork media surface before the long contextual detail;
  React currently puts the full description before the carousel. That ordering
  belongs to #73. PHP's embedded `emerging.codedart.org` artwork is visible
  inside the media surface while React's carousel exposes only the title,
  caption, and controls with an empty embedded surface; that media defect
  belongs to #76.

GitHub comments were added to #73, #76, and #66. No duplicate issue is warranted;
the next implementation unit is #76's isolated collection/embed correction,
followed by #66's shared visual-link/token pass under the existing PM gates.

### New atomic discovery — public Account control

The React public header currently renders brand, CMS navigation, and the
lower-right theme icon only. It has no PHP-equivalent rightmost Account/profile
control, no session-aware profile-photo replacement, and no signed-in account
actions. This is distinct authenticated shell behavior rather than a CSS-only
theme change, so the discovery gate created [#77](https://github.com/cfornesa/augment-humankind-react-node/issues/77), linked to #65/#66 and kept separate from #76. #9 remains the backend auth/session prerequisite and is already closed.

The current actionable parity manifest is reconciled to existing GitHub issues;
no duplicate issue is warranted:

1. **#65 OPEN / P0 tracking parent** — coordinates the atomic public-parity
   child issues #69, #70, and #71; it has no direct implementation scope.
2. **#69 OPEN / P0 tracking parent** — coordinates atomic catalog/detail work:
   #72 and #73.
3. **#72 OPEN / P0** — atomic public catalog/listing parity: portfolio sections,
   listing routes, thumbnails, bounded excerpts, navigation, responsive
   progressive loading, and loading/empty/error states.
4. **#73 OPEN / P0** — atomic collection/exhibit detail presentation parity:
   detail metadata, ordered thumbnails/media, bounded text, navigation, and
   supported actions/states.
5. **#70 OPEN / P0 tracking parent** — coordinates atomic individual piece
   runtime work: #74 and #75.
6. **#74 CLOSED / P0** — atomic individual piece runtime bootstrap/stage parity:
   supported engines, responsive canvas, CSP/resource isolation, and in-stage
   controls. Closed after live post-republish Chrome QA on 2026-09-07.
7. **#75 OPEN / P0** — atomic individual piece immersive/embed route parity:
   viewport-safe isolated routes, return navigation, and copied iframe code.
8. **#71 OPEN / P1 tracking parent** — coordinates atomic collection/exhibit
   stage/media work: #76.
9. **#76 OPEN / P1** — atomic collection/exhibit stage and media-surface parity:
   PHP-like collection canvas, media controls, immersive/embed routes, and
   responsive isolated behavior.
10. **#66 OPEN / P1 / after #72–#76** — PHP visual system and theme semantics:
   admin-selected initial mode plus one lower-right visitor light/dark icon;
   no visitor System/Light/Dark pills. Issue body reconciled on GitHub.
11. **#56 OPEN / P1 / after public-surface work and prerequisites** — complete contextual
   artwork generation, refinement, selected-version editing, preview, and
   recoverable review workflow.
12. **#57 OPEN / P1 / dependency-blocked by #56** — plan-preview-approve
   agentic creation and targeted layer editing.
13. **#77 OPEN / P0** — atomic public account menu/profile parity: rightmost
   desktop control, signed-out/sign-in affordance, signed-in profile-photo or
   icon fallback, account actions, responsive/keyboard behavior, and session
   privacy. Depends on the completed backend auth/session boundary #9; shared
   header styling remains coordinated with #66.

Closed #67 and #68 are already reconciled. The user’s newly emphasized
cross-surface control invariant is an acceptance expansion of #65, not a new
issue. No Docker or schema/provider issue was discovered in this pass.

## #69 PM / engineer / QA handoff — 2026-09-07

PM groomed #69 in `.local/tasks/69-gallery-catalog.md` after fresh Chrome
comparison with the launched PHP `/portfolio`. The engineer committed
`35ff008`, `7d5a765`, and `999150f`: public summaries now use bounded excerpts,
mobile gallery cards match PHP's compact two-column density, and
collection/exhibit detail cards retain stable accessible thumbnail geometry
when media is absent. Typecheck, build, and the full test suite pass.

QA posted `## QA: FAIL` to GitHub #69. The source checks pass, but the required
empty/failure and 320/375/390px browser matrix was not run, and the published
artifact is not authoritative for the latest commits. The local app now has a
dev-only `?__fixture=error` path alongside the existing loading/empty fixtures;
Chrome verified the empty portfolio sections, loading status, and retryable
failure alert. #69 remains open; next action is the remaining local mobile
matrix, then manual sync/republish and the final live browser QA pass.

## #74 PM / engineer / QA reconciliation — 2026-09-07

PM confirmed #74 as the selected atomic unit for ordinary individual-piece
runtime bootstrap and stage policy. Fresh post-republish Chrome evidence still
showed `/pieces/123` falling back with the CSP `unsafe-eval` error even though
the current frontend bundle contained the srcdoc policy; the parent page's
Helmet `script-src 'self'` policy was constraining the sandboxed srcdoc before
its meta policy could apply.

Engineer changed only the piece runtime shell routes (`/pieces/:id`,
`/embed/pieces/:id`, and `/immersive/pieces/:id`) to emit a narrowly scoped CSP
that permits the isolated runtime's inline/eval bootstrap and required media
transport. Ordinary routes retain Helmet's default stricter policy. API tests
assert the scoped header on piece/embed routes and its absence on `/admin/pages`.
Typecheck, full test suite, build, and diff checks passed. After the user
confirmed the successful republish of `90631a5`, Chrome verified a live A-Frame
canvas with no console errors at desktop and 320/375/390px widths. The AX tree
verified stage-first ordering, in-stage controls, navigation, theme control,
versions, context, embed, share, and download surfaces. GitHub #74 received
`## QA: PASS` and was closed after remote-state verification. Collection/exhibit
stage work remains isolated in #76.

## #65 PM / engineer / QA handoff — 2026-09-07

PM groomed #65 into the complete public route/action matrix and reconciled
out-of-scope authoring to #56/#57 and shared visual-system work to #66. The
engineer committed `35c3913` and follow-up `3bd7e5d` after the earlier
`bf55d12` source work: isolated
immersive/embed routes now omit the public shell, the piece source is
stage-first with in-stage controls and an immersive action, and the A-Frame
loader has a disposable Chrome proof of `aframe=true, canvas=1` in the opaque
sandbox. `npm run typecheck`, `npm run build`, and `npm test` pass.

QA is `FAIL`, posted to GitHub #65. The current published artifact is older
(`index-DdJLUPKy.js`, runtime markers from `226b1ab`), so live `/pieces/123`
and `/embed/pieces/123` still show the old hero/control ordering and black
stage; the deployed portfolio still differs from PHP in card density and
spacing. This is a manual deployment verification boundary, not a source-test
failure. #65 remains open; exact next action is sync the committed source and
manually republish, then rerun the desktop/mobile PHP comparison. No
republish was initiated by this session.

## #65 live republish follow-up — 2026-09-07

The user republished and a fresh Chrome audit confirms the CMS collection now
loads four real pieces with thumbnails and working links. The remaining
collection defect is presentation parity: the public hero is still rendered
above the collection and the cards are less compact than the PHP gallery.
The piece route now reaches the stage-first layout and exposes the expected
in-stage controls, immersive/VR link, versions, context, and download actions,
but the stage fails in the published artifact with `PIECE_ENGINE is not
defined` and an A-Frame eval-policy error. Source fix `3bd7e5d`/`b67fd58`
predates this evidence; the follow-up runtime contract fix is pending commit
and deployment verification. Exact next action is deploy that source and
re-run the piece and embed browser probes, then compare portfolio/exhibit
cards against the PHP thumbnails and bounded excerpts.

The next user-confirmed republish removed the `PIECE_ENGINE is not defined`
failure, proving the runtime-contract fix reached the live bundle, but the
published srcdoc still has the older CSP without `unsafe-eval`; A-Frame now
fails specifically on that remaining policy. Local commit `7f75536` also adds
the visible PHP-style `EMBED` disclosure with the exact iframe code and copy
action. The full suite passes after one transient redirect-test retry:
`npm run typecheck`, `npm run build`, and `npm test`. Deploy the current
commits, then verify the A-Frame canvas, embed surface, and portfolio card
framing in Chrome before closing #65.

Parity clarification from the user: functional in-surface button overlays are
the target interaction model for every public art surface, not only individual
pieces. #65 acceptance therefore covers the appropriate PHP-style overlay and
navigation controls for art pieces, piece collections, exhibit collections,
exhibits, immersive routes, and embeddable routes; each surface must retain
its own valid actions, thumbnails/media, and responsive placement.

## Open-issue distillation — live Chrome parity audit — 2026-09-07

The current cache-busted Chrome audit distinguishes retained data from parity
failures:

- Published React `/collections/painful-growth-mistral-vibe` currently exposes
  four real CMS pieces, thumbnails, titles, links, immersive/share/embed
  actions, and the single lower-right icon. The user's “nothing real” symptom
  is not reproduced in this audit, so data absence is classified as
  non-actionable for this evidence boundary; the route remains visually unlike
  PHP because the global hero is present and cards show too much text.
- Published React `/pieces/123` still shows the global hero before the piece,
  places metadata/version/context before the stage, renders the old controls
  outside the stage, and the A-Frame iframe remains black/glitching. PHP puts
  the stage first with controls inside it, then embed/prompt/context/version
  content. This is an implementation defect in #65.
- Published React `/embed/pieces/123` is not a clean PHP-equivalent embed
  surface: it retains the site shell/hero and shows a black runtime stage,
  while PHP `/embed/pieces/123` fills the viewport with the artwork and its
  overlay controls. This remains #65, not a new route issue.
- PHP `/portfolio` uses compact thumbnail cards with short text/excerpts;
  React `/portfolio` uses the celestial background but still has an oversized
  hero and exhibit/collection cards with overly long descriptions and generic
  spacing. This is covered by #65 gallery behavior and #66 full visual-system
  parity.
- Current live React AX exposes only the icon theme toggle, not visitor
  System/Light/Dark pills. That specific pill defect is not reproduced in the
  current artifact, but #66 still owns the PHP theme semantics and styling.
- PHP `/pieces/123` also exposes the direct immersive/VR link, real embed
  action, screenshot/download/VR/sound/controls/fullscreen, prompt, AI
  context, sound feel, and version history. React's route data contains much
  of this, but composition and runtime behavior are not yet equivalent.

The complete manifest remains #65 → #66 → #56 → #57. No duplicate issue or
Docker service is warranted. #65 must be re-groomed with the full route/action
matrix before implementation; #66 follows for the cross-site PHP visual
system; #56 owns authenticated generation/refinement/version review; #57 is
dependency-blocked by #56. Current source commits `bf55d12` and `3827493` are
not live: the published artifact still identifies `index-DdJLUPKy.js` and the
runtime markers from `226b1ab`.

## Open-issue distillation — PHP piece-surface parity scope — 2026-09-07

The PHP reference comparison adds explicit acceptance criteria to #65 before
further implementation:

- the piece detail surface must be stage-first and must not place the global
  hero ahead of the artwork;
- screenshot, download, sound, hand/interaction, fullscreen, and related
  runtime controls must be overlaid inside the artwork stage/canvas;
- the piece must expose a direct immersive/VR action using the PHP route
  semantics;
- the embed action must copy a usable iframe/embed snippet for external pages,
  not merely copy a detail URL;
- prompt, AI context, sound feel, and version history must follow the stage in
  the PHP order, with the complete-piece download and comments retained.

These are covered by existing #65 (public route/runtime parity), not a new
issue. The current source work moves stage controls into the stage surface and
adds the direct immersive/VR action. The remaining implementation/QA work is
to reorder the public piece detail and verify the copied embed snippet and
external `/embed/pieces/:id` route against the PHP behavior. #66 remains the
separate configured shell/theme issue; #56 and #57 remain downstream.

## Open-issue distillation — PHP visual-system parity scope — 2026-09-07

The user requires the React app to match the refined PHP presentation as
closely as practical, while permitting measured improvements. Reconcile these
existing scopes before implementation:

- #66 owns the configured site shell: celestial background/runtime, logo and
  typography treatment, header/navigation framing, page spacing, palette and
  the single icon theme control;
- #65 owns public portfolio/piece composition: compact gallery cards and
  thumbnails, stage-first piece layout, in-stage controls, immersive/VR and
  real embed actions, prompt/context/version ordering, and responsive stage
  sizing;
- the comparison must include `/portfolio`, collection/exhibit surfaces,
  `/pieces/:id`, `/immersive/*`, and `/embed/*` at desktop and mobile sizes;
- visual changes must not remove CMS content, accessibility labels, safe
  iframe isolation, or download/share/comment behavior.

No new issue is warranted: these are acceptance-criteria expansions of #65 and
#66. QA evidence must include PHP and React screenshots/AX trees plus control
and navigation checks, not only route availability.

## Open-issue distillation — live recheck and runtime lifecycle fix — 2026-09-07

The cache-busted published React routes now show the retained collection data,
PHP-style celestial shell, primary navigation, compact thumbnails, and one
lower-right light/dark icon. The visitor-facing System/Light/Dark pills are not
present. PHP `/pieces/123` still renders the live A-Frame artwork, while React
renders the isolated `<a-scene>` without a canvas, so #65 remains open.

This is classified as an implementation defect, not a data or deployment
absence: the live collection API and `/api/art-pieces/123/render` both return
the retained content and the PHP route renders the same piece. The latest
issue-scoped source revision is `26aa45d`, which defers the generated A-Frame
scene bootstrap to the next task after the A-Frame bundle loads; typecheck,
build, and the full test suite pass. Manual next action: sync `main` and
republish `26aa45d`, then rerun the desktop/mobile PHP comparison and verify a
live canvas, model, controls, and gallery matrix before closing #65.

The ordered manifest remains #65 → #66 → #56 → #57. No duplicate issue,
schema/URL/provider change, or Docker service is warranted. #66 remains the
visual/theme issue after #65; #56 owns authenticated generation/refinement/
version review; #57 remains dependency-blocked by #56.

## Open-issue distillation — fresh Chrome/PHP re-audit — 2026-09-07

The user-reported parity failures remain actionable. Fresh Chrome inspection of
the published React routes and the launched PHP application found:

- React `/collections/painful-growth-mistral-vibe` hydrates four retained CMS
  pieces with thumbnails and links, but the collection/detail presentation is
  not yet equivalent to the PHP compact gallery/card treatment and must be
  verified across the portfolio gallery and exhibit surfaces rather than only
  the one direct route.
- React `/pieces/123` exposes the expected metadata and controls, but its
  isolated runtime still renders a small intrinsic canvas in the upper-left of
  a large black stage. PHP fills the stage and exposes its camera/screenshot,
  download, VR, sound, hand, and fullscreen controls around the live artwork.
  The latest pushed fix is commit `895fde9`; it adds the missing
  `unsafe-eval` allowance required by the generated artwork/A-Frame runtime
  while retaining the opaque sandbox. It is pushed but not yet republished.
- PHP `/portfolio` visibly provides compact thumbnail/text cards for native
  exhibit collections, exhibits, platform collections, and platform pieces,
  progressive `See More` loading, and one lower-right dark-mode icon. React
  must preserve that compact gallery behavior and must not expose visitor
  System/Light/Dark pills; `system` is only the admin-selected initial mode.
- PHP `/pieces/123` confirms the complete piece surface: stage controls,
  immersive/VR link, embed action, prompt/context, version history, and live
  artwork. React needs a criterion-level comparison of each action, not only
  route/DOM presence.

Reconciled order remains #65 (runtime/gallery route parity), then #66
(configured PHP visual/theme parity), then #56 (authenticated generation,
refinement, and version review), then #57 (agentic authoring, dependent on
#56). No duplicate issue or Docker service is warranted. The exact next action
is the PM/engineer pass for reopened #65, followed by commit/push, manual
republish, and desktop/mobile Chrome QA.

## Open-issue distillation — #65 mobile runtime follow-up — 2026-09-07

Post-republish desktop verification passed, but a fresh mobile reload exposed
the underlying runtime boundary defect: the opaque artwork iframe contains the
`<a-scene>` markup but no A-Frame canvas because Helmet's default
`Cross-Origin-Resource-Policy: same-origin` blocks the external
`/piece-runtime/*` bundles from an opaque `sandbox="allow-scripts"` frame.
This remains within #65. The narrowly scoped server fix emits
`Cross-Origin-Resource-Policy: cross-origin` only for the static runtime
assets, then requires commit/push, republish, and renewed desktop/mobile PHP
comparison. The opaque sandbox remains in place.

The deployed artifact still falls back on a valid `/pieces/123` render after
that header fix, so the next issue-scoped source change is commit `e5802f9`.
It preserves a bounded first-line runtime error in the fallback instead of
discarding the iframe's diagnostic message. Replit must consume this commit
before the exact A-Frame bootstrap failure can be fixed and reverified.

## Open-issue distillation — #65 reopened after stage-sizing QA — 2026-09-07

Fresh post-republish Chrome verification passed the #65 public parity gate.
The collection shows four ordered CMS cards with media, the piece iframe
renders artwork, and the published `/piece-runtime/piece-runtime.js` path now
serves JavaScript (`text/javascript`, 158399 bytes) rather than the SPA shell.
The piece page exposes PHP-equivalent context and controls: prompt, AI
profile/model, sound feel, version history, screenshot, sound, Full ZIP and
Non-camera ZIP, fullscreen, interaction guide, embed/share, and complete-piece
download. Immersive collection/embed routes and portfolio progressive loading
also passed live checks. GitHub issue #65 is closed after the QA comment and
remote-state verification.

Fresh follow-up comparison found one remaining #65 defect: the published
isolated A-Frame stage renders the artwork at intrinsic width in the upper-left
and leaves most of the stage empty black, unlike PHP's responsive framed stage.
GitHub #65 was reopened with this criterion-level QA finding. The source fix
adds full-viewport sizing for html/body/A-Frame/canvas content; it still needs
commit/push, republish, and desktop/mobile browser verification.

The next ordered work is the reopened #65 stage-sizing fix, then #66
(configured visual system and theme parity), then #56 (generation/refinement/
version review), then #57. The new source still requires commit/push and a
manual Replit sync/republish before #65 can return to QA.

## Open-issue distillation — fresh user-reported parity re-audit — 2026-09-07

Fresh Chrome confirms that the published React collection and piece routes do
hydrate real CMS content, but the public shell does not apply the configured
PHP `celestial` visual runtime. It remains a generic black/editorial layout
instead of the PHP star field, script-style title treatment, logo layout, blue
framed gallery, and celestial controls. The current published shell has only
the lower-right icon theme toggle; no System/Light/Dark pills were present.

This visual gap is mapped to existing GitHub #66, while the stage defect is
mapped back to reopened #65; neither is duplicated. #66's criterion-ready
scope is the admin-selected default mode and persisted theme runtime across
public pages, PHP celestial background/logo/navigation/typography/borders/cards
and gallery framing, responsive and reduced-motion behavior, one visitor
light/dark icon toggle, and fail-closed behavior for rejected runtime code.
#65 owns route/content and isolated-runtime behavior. #56 owns
authenticated generation/refinement/version review, and #57 remains dependent
on #56.

Exact next action: finish the #65 sizing fix and its deployment QA, then
continue #66's configured runtime-theme implementation. No new issue or Docker
container is warranted.

## Open-issue distillation — fresh live runtime failure investigation — 2026-09-07

Fresh Chrome evidence supersedes the earlier live-pass wording: the published
collection API and DOM now contain the four real CMS cards, navigation, and the
icon-only theme control. The published piece route still displays a blank
isolated iframe because the runtime asset is not in the deployed artifact:
`/piece-runtime/piece-runtime.js` returns the app shell instead of JavaScript.
The collection comments resource is a known disabled-comments 404 and must
remain optional in the deployed artifact.

The ordered work remains #65 → #66 → #56 → #57. No duplicate issue is needed.
Issue #65 now has implementation commit `caf1817` and a criterion-level
`QA: FAIL`: automated checks pass, but populated browser proof is pending
because the configured local PostgreSQL database is absent and the runtime
commits were not yet in the published artifact. The source-side hardening is
now implemented and pushed through `a9b4eb1`; Replit must pull/sync `main` and
republish before the final browser QA pass. Manual sync/publish is a
deployment gate, not evidence of completion.

## Open-issue distillation — 2026-09-07 (Chrome/PHP comparison after republish)

GitHub is the remote status authority. A fresh Chrome audit contradicted the
prior closure evidence: live public detail routes still fail or remain visually
incomplete, and the piece-generation loop has not been proven end to end. The
issues below were reopened rather than duplicated and must proceed through
PM → engineer → QA → remote closure one issue at a time.

Current deployment handoff: fresh Chrome verifies the published collection,
piece, navigation, theme-toggle, and exhibit-collection thumbnail surfaces,
but the PHP comparison still finds bounded-excerpt, piece-stage-control, and
configured-theme-runtime parity gaps. The custom domain also still observes
the prior artifact for `/immersive/exhibits/{slug}`. Local `main` is clean at
`626be3f`; source/tests are not evidence that this exact revision is live.

| Order | Issue | Class / status | Dependencies | Exact next action |
|---:|---|---|---|---|
| 1 | [#68](https://github.com/cfornesa/augment-humankind-react-node/issues/68) local rewrite launcher environment/data availability | P0 / COMPLETE / CLOSED | none | Complete; QA PASS, commit `cf9974b`, and remote closure verified. |
| 2 | [#65](https://github.com/cfornesa/augment-humankind-react-node/issues/65) public route and gallery interaction parity | P0 / OPEN / REOPENED | none (formerly #68) | PM: re-groom detail loading, thumbnails, gallery views, embeds, and immersive routes against fresh PHP/live evidence. |
| 3 | [#66](https://github.com/cfornesa/augment-humankind-react-node/issues/66) public visual system and day/night theme parity | P1 / OPEN / REOPENED | #65, #68 | PM: remove the unconditional System/Light/Dark pills and match the admin-configured default plus PHP lower-right icon toggle. |
| 4 | [#67](https://github.com/cfornesa/augment-humankind-react-node/issues/67) full admin-console experience and visual parity | P1 / COMPLETE / CLOSED | #66, #68 | Complete for the reconciled admin-shell scope; QA PASS, commit `da35144`, and remote closure verified. |
| 5 | [#56](https://github.com/cfornesa/augment-humankind-react-node/issues/56) contextual artwork generation, refinement, and version review parity | P1 / OPEN / REOPENED | #67, #68 | PM: re-groom PHP piece generation, version selection, runtime preview, and recoverable review workflow with isolated fixtures. |
| 6 | [#57](https://github.com/cfornesa/augment-humankind-react-node/issues/57) plan-preview-approve agentic piece creation and targeted layer editing | P1 / OPEN / REOPENED | #56 | Dependency-blocked until #56’s generation/review boundary is reverified; then PM grooming. |

Evidence: the local PHP reference is running at `127.0.0.1:8080` and visibly
shows populated portfolio collections/exhibits, primary navigation, a theme
control, and progressive “See More” content. The local React rewrite is running
at `127.0.0.1:5173`, but its API returns `database_not_configured` because
`scripts/dev.mjs` does not load `.env`; the page consequently shows “Published
content could not be loaded.” The live HTTPS rewrite currently exposes
populated navigation, portfolio items, and System/Light/Dark controls, so the
attached failure is deployment/runtime-state evidence that must be reconciled,
not proof that the PHP reference lacks those features.

Blockers: the live deployment remains a verification boundary for diagnosing
which deployed artifact/API combination is active; local configured PostgreSQL
and the launched PHP app are available. No Docker Compose runtime exists in the
PHP repo; Docker Desktop is running but has no applicable PHP container.
Production data access remains read-only; all mutation/browser fixtures must be
isolated. No schema, URL, OAuth, provider, or sandbox-policy change is
authorized by this distillation.

### P0 — Prevent Replit publish from re-adding invalid version uniqueness

Status: COMPLETE / QA PASS / CLOSED;
archived in `_docs/task-records/p0-replit-version-constraint-drift.md` and
GitHub issue [#64](https://github.com/cfornesa/augment-humankind-react-node/issues/64). The PostgreSQL development target can retain the
target-only `art_piece_versions_piece_version_unique` constraint and
`ai_personas_user_id_fkey`; the approved schemas intentionally preserve legacy
version history and unmapped persona identifiers. Migrations `0005` and
`0006` remove only those constraints, preserving all rows. Replit republish and
credential-free smoke both passed; GitHub #64 is closed.

### P0 — Restore production PostgreSQL availability and public content

Status: COMPLETE / QA PASS / CLOSED: [#61](https://github.com/cfornesa/augment-humankind-react-node/issues/61).
The approved retained-content cutover loaded 41 mapped tables into the Replit
Production Database. Read-only parity verification reported zero count/digest
and foreign-key orphan mismatches. The final credential-free smoke returned 200
for `/`, `/health`, `/health/database`, `/api/site`, `/api/navigation`, and
`/api/pages`. Replit artifact `ef81c2f3` remains the published artifact
observed in the deployment UI; a later republish was cancelled at a schema
gate that proposed re-adding an incompatible uniqueness constraint and a
 destructive delete-data option. Task record:
`_docs/task-records/p0-production-postgres-availability.md`.

### P0 — Rehearse and verify MySQL-to-PostgreSQL data parity

Status: QA PASS / CLOSED: [#62](https://github.com/cfornesa/augment-humankind-react-node/issues/62).
Goal: replace synthetic/schema-only PostgreSQL proof with guarded source export,
disposable target import, complete reconciliation, recovery evidence, and a
future-cutover checklist. Guarded implementation and contract tests pass, but
the guarded source-to-disposable-target rehearsal imported 41 mapped tables,
replayed idempotently, and reported zero count, digest, or foreign-key/orphan
mismatches. The independent recovery harness and repository checks pass.
Production cutover was separately approved and completed under #61. Task record:
`_docs/task-records/p0-mysql-postgres-data-parity.md`.

### P1 — Add production-safe database and parity observability

Status: COMPLETE / QA PASS / CLOSED: [GitHub #63](https://github.com/cfornesa/augment-humankind-react-node/issues/63). Goal: prevent 200 liveness from
masking unavailable public content. The credential-free smoke command,
classifier tests, operator runbook, and successful post-cutover smoke evidence
are complete. Task record: `_docs/task-records/p1-production-parity-observability.md`.

### #60 — Enable OAuth sign-in with a supported provider

Status: COMPLETE / QA PASS / closed; [GitHub #60](https://github.com/cfornesa/augment-humankind-react-node/issues/60).
Owner: auth/API engineer; QA: security/browser QA.
Goal: Enable user-selected OAuth providers (GitHub and Google) for member and admin sign-in.
Unconfigured providers (WordPress, Microsoft, Facebook) degrade gracefully and are removed from the login UI.
Acceptance: all criteria verified; published HTTPS callbacks behind proxies, member/admin role separation via `ADMIN_EMAILS` and `ADMIN_GITHUB_USERNAMES`, single-use OAuth state, secret redaction, and login UI dynamic provider rendering via `GET /api/auth/providers` implemented in commits `2d12dff` and `c211847`.
Evidence: `apps/api/tests/oauth.test.ts` (19/19 passed), `npm run check` (235 API tests, 16 web tests, safety, discovery), `npm run replit:verify`, and `npm run db:postgres:verify`. Terminal status: closed.

### #59 — Enable production email delivery for sign-in and contact flows

Status: CLOSED / RETIRED per repository owner authorization; [GitHub #59](https://github.com/cfornesa/augment-humankind-react-node/issues/59).
Owner: mail/API engineer; QA: mail/integration QA.
Goal: Production email delivery retired in favor of OAuth sign-in (#60).
Acceptance: SMTP environment variables remain optional; omitting them boots cleanly without errors in both development and production with `config.smtp = undefined`. `LocalLoginView` dynamically detects unconfigured mail and cleanly hides the email sign-in form. Custom contact forms fail closed (`submission_unavailable`), and public CMS pages without form sections do not display contact forms.
Terminal status: closed (not planned).

## Historical open-issue distillation — 2026-09-05 (all closed)

### AH-15 — Current PostgreSQL completion scope

Status: COMPLETE / QA PASS / closed; [GitHub #54](https://github.com/cfornesa/augment-humankind-react-node/issues/54).
Owner: database engineer; QA: parity QA. Full 49-table PostgreSQL application schema (`0000-application-schema.sql`)
bootstrapped with complete column inventory parity. Quoted metadata queries (`SHOW COLUMNS`, `SHOW TABLES LIKE`)
and `tablesWithoutNumericId` filtering in `postgres-compat.ts` verified. Fail-closed target guards and dialect
directory resolution in `migrate-database.mjs` implemented. Dedicated verification harness (`scripts/verify-postgres-harness.mjs`,
`npm run db:postgres:verify`) verified against disposable PostgreSQL: schema creation, 5 migrations, idempotent replay,
real writes/reads, BYTEA roundtrip, rate limit upsert, transaction rollback, and pool concurrency (16 requests).
Report: `docs/postgres-compatibility-report.md`. Terminal status: closed.

### INFRA-02 — Automate complete verification in CI

Status: COMPLETE / QA PASS / closed; [GitHub #55](https://github.com/cfornesa/augment-humankind-react-node/issues/55).
Owner: engineer; QA: infrastructure/browser QA. Repository CI workflow `.github/workflows/ci.yml` added
with two parallel jobs: `quality` (Node 20, locked `npm ci`, unified `npm run check`, `npm run release:verify`)
and `postgres` (PostgreSQL 16 service container, `npm run db:postgres:verify`, `npm run db:concurrency:verify`).
Root `npm run check` and `npm run release:verify` updated to include web suite (`@augment-humankind/web`).
`docs/testing-strategy.md` updated with executable test commands and CI workflow documentation.
Terminal status: closed.

### FP-18 — Complete artwork authoring parity

Status: CLOSED. Owner: artwork engineer;
QA: parity/API/browser QA. [GitHub #56](https://github.com/cfornesa/augment-humankind-react-node/issues/56).
Goal: connect template creation, selected-version source, contextual/scoped
refinement, plan/diff/preview, accept/reject and recoverable draft attempts.
Acceptance: all eight criteria in the issue, including optional settings/media
preservation, atomic/stale-safe acceptance and deterministic browser evidence.
Evidence: `## QA: PASS` on issue #56. Verified by `apps/api/tests/art-piece-authoring.test.ts`,
`apps/web/src/artwork-editor.test.ts`, `npm run db:postgres:verify`, and `npm run check`.
Terminal status: closed.
Durable context: `.agents/memory/ai-and-provider-failures.md`.

### AG-01 — Agentic piece creation and targeted layer editing

Status: CLOSED. Owner: artwork/AI engineer;
QA: security/parity/browser QA. [GitHub #57](https://github.com/cfornesa/augment-humankind-react-node/issues/57).
Goal: one bounded plan → preview → approve workflow for creation, named
template regions/source selections and related piece settings. Acceptance:
all eight issue criteria, including target limits, proposal-bound approval,
stale/duplicate protection, cancellation and recoverable versions.
Evidence: `## QA: PASS` on issue #57. Verified by `apps/api/tests/agentic-piece-authoring.test.ts`,
`npm run db:postgres:verify`, and `npm run check`.
Terminal status: closed.
Alternative A (allowlisted template regions/source selections with existing versions) selected.
Durable context: `.agents/memory/ai-and-provider-failures.md`.

### FP-19 — Public blog/search filter parity

Status: CLOSED. Owner: web/API engineer;
QA: public parity/browser QA. [GitHub #58](https://github.com/cfornesa/augment-humankind-react-node/issues/58).
Goal: combined blog query/category/sort and retained site-search type/sort.
Acceptance: the six linked issue criteria cover URL state, bounded queries,
published privacy, invalid/empty states and API/browser verification.
Evidence: `apps/api/tests/blog-filters.test.ts` (9/9 passed),
`apps/web/src/search-params.test.ts` (5/5 passed, 16/16 total web passed),
`scripts/verify-postgres-harness.mjs` live PostgreSQL verification, `npm run check`,
and `npm run release:verify`. Terminal status: closed.
Durable context: `.agents/memory/legacy-product-contracts.md`.

### AH-16 — Current deployment evidence scope

Status: COMPLETE / QA PASS / CLOSED; [GitHub #53](https://github.com/cfornesa/augment-humankind-react-node/issues/53).
Owner: deployment operator; QA: deployment/security/browser QA. Existing local
implementation and QA remain evidence. Acceptance retains all seven runtime,
origin/security, secrets, durable-media, scheduler and deployment criteria.
Published deployment evidence was recorded on #53 after the successful Replit
Cloud Run deployment. Remaining schema-gate smoke evidence is tracked by #64.

## Historical task records (status superseded by the current manifest)

Status: local MVP scaffolding and implementation. This replaces the inherited
Django/animation task plan. The PM -> engineer -> QA workflow remains active,
but every task below is specific to the React/Node rewrite.

## Operating gates

- Product-slice implementation must follow the legacy inventory and behavior
  crosswalk; database-independent workspace scaffolding is allowed first.
- The PHP and React/Node applications may connect concurrently to the same
  MySQL database during replacement. The API runtime must use an explicit,
  bounded, queued connection-pool configuration sized for the aggregate worker
  budget; only disposable fixtures may be used for automated destructive tests.
- No dependency may be installed until `docs/architecture-gate.md` is
  approved and `docs/dependencies.md` is updated.
- Do not use copied credential files implicitly; shared-database writes require
  an explicit runtime configuration and targeted operator authorization.
- Public URL changes, schema changes, OAuth configuration, public API
  contracts, and external vendors require explicit approval.
- GitHub issues are required for actionable work; each task must link to its
  actual issue once authenticated repository access is verified.
- Reconciled manifest: `docs/task-distillation.md` (local staging only).

## Discovery tasks

### AH-01 — Reconcile the project plan

Owner: PM. Replace inherited product tasks with this map and keep the existing
agent workflow. Acceptance: the workflow references this file, no inherited
Django/animation task is actionable, and the legacy application remains a
read-only reference.

### AH-02 — Verify Hostinger feasibility

Owner: PM. Confirm the actual Cloud Startup hPanel capabilities, Node runtime,
MySQL limits, backups, environment variables, logs, restarts, and scheduled
jobs. Acceptance: `docs/hosting-and-database.md` contains account-specific
evidence or clearly marked open questions.

Completed evidence record: `docs/hosting-and-database.md` now captures the
user-confirmed Cloud Startup/New Website workflow, Node 20.x, secret
environment variables, existing production MySQL reuse, the working
`node-portfolio` deployment reference (`npm install`, `server.bundle.js`, and
auto-deployment), and the supplied resource/operations screenshot. Restart,
redeploy internals, import limits, cron execution, and final process topology
remain explicitly marked as deployment-time questions.

### AH-03 — Reconcile shared database and isolate write tests

Owner: engineer. Use the shared production MySQL database as the authoritative parity
backend during coexistence, while creating a separate disposable-test target
for destructive verification. Acceptance: controlled shared-runtime access,
non-production safeguards, repeatable verification, and concurrent connection
pool behavior are documented. Shared-database inspection and explicitly
authorized application writes remain distinct from automated test writes.

Completed locally: the approved read-only source was exported through the
guarded `mysql2` exporter into the local rewrite database, and the deterministic
`<LOCAL_DB_NAME>_test` target can be reset from that sanitized local copy with
`npm run db:test:reset`. Do not use the live target for tests, imports, or
migrations.

### AH-04 — Inventory the legacy application

Owner: PM + engineer. Catalog routes, redirects, APIs, roles, content,
media, artwork, collections, admin functions, flags, jobs, algorithms, and
tests. Acceptance: `docs/legacy-inventory.md` is reviewed against the source.

Next action: reconcile the live schema snapshot in
`docs/source-column-inventory.md` (49 live tables and 590 live columns versus
the previously incomplete 48-table/533-column source inventory, including the
live-only `art_piece_categories` junction table), then enrich
`docs/route-matrix.md` using the exact declarations in
`docs/legacy-route-catalog.md` and handlers in
`docs/legacy-route-handlers.md` with status/redirect, auth, content type, and
acceptance evidence; reconcile the column-level schema map against the
ordered setup manifest.

### AH-05 — Build the behavior crosswalk

Owner: PM. Classify every capability as preserve, redesign internally, defer,
or retire, with acceptance evidence and approval gates. Acceptance:
`docs/behavior-crosswalk.md` has no unclassified core capability.

Completed: the supplemental AH-05 disposition register in
`docs/ah04-ah05-decision-matrix.md` classifies every inventory capability,
names its evidence or approval boundary, and preserves uncertain provider,
browser, export, and deployment work as explicit follow-up. GitHub issue #4
is closed; implementation continues through the linked issues.

### AH-06 — Approve the architecture — complete

Owner: human + PM. Compare the React, Node, MySQL, auth, media, validation,
migration, and test choices against Hostinger and the parity requirements.
Acceptance: `docs/architecture-gate.md` and `docs/dependencies.md` are
approved before package installation.

Decision: React/Vite/TypeScript, Express/Node/TypeScript, MySQL through
`mysql2`, project-owned SQL migrations, Zod, Helmet, same-origin intent,
server-side sessions with secure cookies and CSRF, and deterministic local
integration doubles. See `DECISIONS.md` and `docs/dependencies.md`.

Hostinger deployment and account-specific production MySQL operations remain
separate gates.

The test stack and release evidence must follow `docs/testing-strategy.md`.
Security controls and their evidence must follow `docs/security-model.md`.

### AH-06a — Local workspace and run command — complete

Owner: engineer + QA. Provide a database-independent React/Vite frontend and
Express API with one root development command. Acceptance: `npm install`,
`npm run dev`, `npm run typecheck`, `npm run test`, and `npm run build` work;
the API has a health endpoint; startup never reads or connects to the copied
production `.env`; and no Hostinger deployment is performed.

Completed: workspace manifests, Vite React shell, Express health endpoint, API
test, database configuration boundary, and `scripts/dev.mjs` are present.
The approved read-only `/api/site`, `/api/navigation`, and `/api/pages` slice
now passes database-double tests and live smoke checks. The React shell,
canonical routes, browser QA, and remaining database-backed features are still
open; create isolated rewrite-development and disposable-test targets before
write, migration, or destructive verification.

### AH-06b — Keep the local workspace reproducible — complete

Owner: engineer; QA: repository verification. The root lockfile and workspace
scripts provide the documented `npm install`, `npm run dev`, `npm run build`,
`npm run typecheck`, and `npm run test` workflow. Acceptance evidence is the
clean install, passing checks, and local frontend/API smoke test recorded in
the current handoff.

### AH-06c — Establish local configuration and logging boundaries — complete

Owner: engineer; QA: security review. Add safe configuration parsing, redacted
startup diagnostics, request error handling, bounded JSON payloads, and a
clear distinction between readiness and database connectivity. Acceptance:
missing optional local configuration gives truthful errors, secrets never
appear in logs or bundles, and startup remains database-independent until an
explicitly named rewrite database is configured.

Completed: explicit rewrite-only configuration parsing, redacted startup
diagnostics, bounded JSON/error responses, and separate API/database health
boundaries are implemented and covered by API regression tests. QA passed on
GitHub issue #5. Next action: proceed to the approved public-shell slice after
AH-04 and AH-05 are ready.

## Core-first implementation sequence

### INFRA-01 — Shared MySQL concurrency and coexistence runtime

Status: complete; [GitHub #47](https://github.com/cfornesa/augment-humankind-react-node/issues/47).
The PHP and React/Node applications are concurrent clients of the same MySQL
backend during replacement. The API accepts an explicit shared target, uses a
configurable queued pool per Node process, validates aggregate worker budget,
and reserves destructive verification for disposable data. Local connection,
transactional integration, concurrency, and repository gates pass; actual
deployment capacity remains a verification boundary.

The first implementation gate is defined in `docs/local-mvp-scope.md`.

### AH-07 — Public shell and canonical content

Status: complete for this issue's shell foundation; GitHub issue #6 is closed.
Browser QA covered populated, empty, loading, not-found, keyboard-focus, and
375px responsive states with no visible console errors; the shell includes a
skip-to-main link and reduced-motion CSS behavior. Broader route parity remains
in AH-07a and its dependent issues.

React shell, site settings, navigation, public pages, canonical URLs, and
redirect behavior.

Current implementation slice: the Editorial shell consumes the approved
site/navigation/pages read APIs, including sanitized published page sections;
system navigation items preserve their configured URL when no page slug is
available, preventing valid links from collapsing to `/`;
deterministic legacy redirects are covered
for `/feeds`, the portfolio archive aliases, and portfolio category aliases;
unknown API paths return bounded 404 JSON; and the shell renders a not-found
state for unknown public page paths. The approved blog/category read slice
also covers bounded posts, post detail, categories, and category-post queries.
Public page `contentHtml` is now preserved additively beside the plain-text
projection and rendered only through the React allowlist sanitizer; the
protected editor round-trips stored HTML. Full route, comments, feed, media, portfolio, browser, and
slug-history coverage remains open in AH-07a/AH-10.

The protected site-settings boundary now supports bounded reads and updates of
non-secret `site_settings` identity fields; executable theme code and provider
credentials remain excluded.

The protected site-identity surface also exposes active theme code and
permanent snapshot history from the existing theme tables. Approved theme
upsert, reset, snapshot-before-save, and revert writes are implemented with
admin/CSRF protection and bounded code fields; AI theme generation/refinement
remain separate provider work.

### AH-07b — Approved read API and typed client — complete

The documented shell/read contracts, bounded errors and payloads, anonymous
validation coverage, and typed React response models passed QA. GitHub issue
#8 is closed; remaining route and domain parity work remains in the dependent
issues above.

### AH-08 — Identity and authorization

Sessions, authentication providers, profiles, admin authorization, protected
content, secure cookies, CSRF, and rate limits.

Current implementation slice: the public `/user/{username}` profile view and
bounded profile API expose only public profile, post, piece, and comment
summaries. Database-backed session lookup/creation and revocation, secure
session cookies, signed CSRF tokens, session inspection, logout, and a
development-only deterministic login hook are now implemented. Real
OAuth/magic-link delivery and protected operations outside the current slice
remain open.

The AH-08 acceptance criteria passed QA and GitHub issue #9 is closed. OAuth
and magic-link delivery, shared multi-process rate limiting, and any remaining
protected operation remain separate follow-up work.

Existing deterministic login, comment-write, and admin-write operations now
have bounded local rate limits with HTTP 429 and Retry-After responses. A
shared rate-limit store remains a release-readiness concern for multi-process
hosting.

### AH-09 — CMS and media

Status: complete for the AH-09/#10 CMS-integrity boundary; GitHub issue #10 is
closed. Media upload lifecycle remains AH-09a/#11.

Pages, drafts, system-page protections, navigation ordering, media metadata,
uploads, content inspection, and media delivery.

Current implementation slice: admin page create, edit, and soft-delete are
available through bounded Node APIs. Slugs are normalized and reserved route
names are rejected; renamed pages record slug-history redirects; drafts remain
private; and the `home`, `about`, and `contact` system pages cannot be deleted.
Sections, navigation ordering, and CMS audit retention are implemented and
unit-tested. Approved native media delivery, inspected draft-first upload,
confirmation, replacement, soft deletion, and permanent deletion are also
implemented against the existing `media_files` LONGBLOB shape. Native media
ownership is implemented for #11 through the approved local additive owner
relation; FP-04a/#22 completed the cross-domain attachment mapping and
confirmed-only picker workflows.
Page creation now records the
authenticated author in `pages.author_user_id`, and the protected admin read
exposes that attribution without adding it to public responses. Page edit
optimistic-concurrency controls now compare
the protected read timestamp and reject stale writes before navigation or
slug-history side effects. Transactional real-database media lifecycle QA
passes against the
disposable `local_augment_test` target; the shared production MySQL database
remains read-only.

Page-section create, edit, delete, and reorder APIs are also implemented with
bounded content/metadata, parent-page scoping, required-section protection,
and admin session/CSRF checks. The local React surface now provides `/admin/pages`
for authenticated page selection, metadata create/edit, soft deletion, and
content-section add/remove operations; it intentionally exposes no public
admin link and reports unauthenticated or unavailable states visibly. The
same surface now edits section heading/content and reorders sections through
the protected APIs while required-section deletion remains server-protected.
The authenticated `/admin/media` surface now provides inspected raw-file upload,
required alt-text confirmation, safe image previews, and soft/permanent
deletion controls; replacement now follows the same inspected draft-first and
reconfirmation lifecycle. Media-to-content attachment remains open.
Form-backed page sections now load active display-safe `forms` and ordered
`form_fields` metadata and render bounded controls in public pages; newsletter
submissions now use a bounded, duplicate-safe persistence path. The local page
editor assigns existing managed forms to sections, and the protected forms
editor manages form metadata, recipient configuration, and fields. Contact/
email submission delivery remains open until an approved SMTP boundary exists.

### AH-10 — Blog and publishing

Posts, categories, comments, feeds, search, scheduled publishing, and
human-initiated syndication with truthful provider failures.

Current implementation slice: published post listing/detail, active blog
categories, category detail, category-post listing, category Atom/JSON feed
aliases, and bounded Atom, JSON Feed, and mf2 read outputs are available
through anonymous read APIs and the React blog views. Comments, search,
scheduled-publishing jobs,
human-initiated syndication, and richer feed/content compatibility remain
open.

The protected post editor now loads active drafts and blog categories and
replaces validated `post_categories` assignments without touching portfolio
taxonomy. Category side effects and richer write-side validation remain open.

The legacy `/export.json` and `/export/json` aliases now return the same
bounded published JSON Feed contract as the canonical JSON feed read.

The AH-10a feeds/search/scheduled-job subset passed QA and GitHub issue #13 is
closed. The related moderation and provider child work was completed through
the issue-specific backlog. Published rich HTML now renders through the
dependency-free same-origin allowlist sanitizer and was verified in the local
browser; no executable external embeds are accepted.

The local React surface now also provides direct-address `/admin/posts` for
authenticated post create/edit/soft-delete. It reuses the existing protected
Node write APIs, supports draft, published, and scheduled submissions, and
reports authentication and validation failures visibly. The protected admin
post list includes active draft, published, and scheduled records. The editor
loads blog categories and replaces validated post-category assignments without
touching portfolio taxonomy.

The current read slice now also includes legacy-compatible public comment reads
for posts, art pieces, exhibits, and exhibit collections. The React detail
views render those comments. The first authenticated comment-write slice is
now implemented for post, art-piece, exhibit, and exhibit-collection creation
plus owner-only edit and soft-delete. It requires the session/CSRF boundary,
bounds content to 1–500 characters, and preserves the legacy honeypot behavior.
Moderation and richer account/provider behavior remain open. Transactional
local-MySQL coverage verifies draft privacy, due scheduled publication, and
post soft deletion without persisting test rows.

`GET /api/posts/{id}/full` also preserves the complete stored published-post
content contract. Published post detail views render that content through the
dependency-free same-origin allowlist in `apps/web/src/rich-content.ts`;
executable embedded iframe behavior remains intentionally excluded by the
approved security boundary.

The initial admin post-write slice now supports create, edit, and soft-delete
through the Node API. It requires an authenticated admin session and CSRF
token, validates title/content/status/scheduling, keeps drafts and scheduled
posts out of public reads, and does not invoke syndication or category/section
side effects yet. Admin comment moderation also supports a bounded active
comment list and admin-only soft deletion through the approved API boundary.
The React client exposes that moderation boundary at `/admin/comments`,
including clear unauthenticated/error states and a move-to-trash action.

The scheduled-publishing slice now provides a secret-protected
`/api/cron/publish-posts` job. It promotes due scheduled posts idempotently,
returns the transitioned ids, and records success/failure outcomes through the
legacy `audit_log_events` schema. Manual feed ingestion now uses the same
SSRF-safe importer, idempotent pending-import workflow, source status updates,
and audit evidence; automatic refresh and external syndication remain separate
parity work.

Admin navigation management now supports external-item creation with safe
HTTP(S) URLs, external label/target changes, visibility toggles, visible and
hidden ordering, and external-item deletion. Page and system navigation items
remain protected from external-only mutations; page-save synchronization is
implemented through the existing page-navigation boundary.

Form management now supports authenticated `/admin/forms` metadata
list/create/edit operations while excluding recipient addresses, reCAPTCHA,
and provider secrets. Public form display and newsletter submission are also
implemented. Form-field list/create/edit/delete is now available with bounded
options and ordering; recipient configuration, SMTP/provider delivery, and
admin-only recipient email configuration now uses the existing schema column.
SMTP/provider delivery remains future work; confirmed image attachment is
available for post featured images and artwork version media references.

### AH-11 — Artwork and immersive surfaces

Artwork, versions, AI boundaries, exhibits, collections, exports, camera/audio
permission states, and reduced-motion/accessibility behavior.

Current implementation slice: safe active art-piece listing/detail,
non-draft version-history, platform-collection detail, and ordered item reads
are available through bounded anonymous APIs.
The React client also renders portfolio, piece-detail, collection-detail, and
exhibit-discovery views from those safe APIs and links to the complete ZIP
downloads.
The piece-detail view now also renders the selected current version through
`GET /api/art-pieces/{id}/render` in an opaque-origin sandbox with restrictive
CSP, preserving the legacy interactive-runtime capability without granting
the stored artwork access to the parent session.
The bounded deterministic ZIP primitive in `docs/export-format.md` is also
available for complete HTML/CSS/JavaScript and binary-asset exports, and the
repository can assemble a selected piece version from the live schema through
read-only queries, including collection-wide assembly for active art pieces
and standalone media assets. The dedicated piece and collection ZIP download
routes are implemented; binary media access, remaining collection item types,
immersive behavior, and AI/provider boundaries remain open.

Admin piece create, metadata edit, provider-free append-only source-version
creation, soft deletion, and version lifecycle management are now implemented.
Version lifecycle includes bounded edit, current-version selection, safe
deletion guards, and provider-free forking into an owned draft. HTML/CSS/
JavaScript source is bounded and stored as version provenance. Version create/
edit now accepts bounded structured media references into the existing
`art_piece_version_media_refs` relation; AI generation, category assignment,
and immersive behavior remain open. Protected artwork category assignment now
uses the existing portfolio taxonomy relation; AI generation and immersive
behavior remain open. A protected all-status artwork admin list is now
available for the local editor, and `/admin/pieces` now exposes bounded
artwork create/edit/soft-delete controls plus the portfolio-category picker.
The editor also loads approved media metadata for version references when
source code is supplied.
The editor also displays bounded version-history metadata, including draft
attempt status and notes, through a protected admin read route; source code
and binary media are excluded from that response.
Disposable MySQL integration coverage verifies form metadata/field lifecycle
and artwork category assignment against `local_augment_test` with rollback.
The post editor can also attach confirmed image media through the existing
featured-image URL field using same-origin `/media/{id}` references.
The page editor now uses a protected all-status page list so drafts are
available locally without changing public page visibility.

The same safe read boundary now includes active exhibit listing, detail, and
ordered item metadata reads. A live read-only smoke test verified the detail
and item endpoints against the approved production database; direct binary
media delivery and rich embedded-surface rendering remain separate security
and export decisions. The approved `/portfolio/exhibits` discovery route and
`/portfolio/exhibit/:slug` detail view now render exhibit metadata, approved
same-origin image media, and labeled non-image items.
The Vite development server proxies the approved `/media/*` and `/image/*`
binary routes to the local API, and browser smoke verified three real exhibit
images loaded successfully. The narrowly scoped archive proxy was also
verified with a header-only request returning `200 application/zip` and an
attachment disposition for a real local piece.
Platform collection details now expose ordered art-piece links and safe
thumbnails without requesting the exhibit-only comment endpoint.

### AH-13 — Confirm Replit production architecture and deployment prerequisites

Status: complete — PM grooming, engineering, QA, and reconciliation complete; [GitHub #51](https://github.com/cfornesa/augment-humankind-react-node/issues/51) is closed.
Replit with PostgreSQL is the approved primary architecture. Define the
concrete runtime, secrets, storage, jobs, security, portability, and local
verification contract for the existing React/Node application. Account-specific
plan limits and deployment-operation observations are later deployment evidence,
not prerequisites for local implementation. No deployment, vendor adoption,
production write, or data migration occurs in this task.

Completed: `docs/replit-deployment-contract.md` records the approved contract;
`npm run release:verify` passed all six local checks; QA PASS was posted to
GitHub and the issue was closed. See
`.local/tasks/ah-13-replit-runtime-contract.md`.

### AH-14 — Verify reversible migration of existing content to the selected Replit runtime

Status: complete — PM grooming, engineering, QA, and reconciliation complete; [GitHub #52](https://github.com/cfornesa/augment-humankind-react-node/issues/52) is closed.
Inventory and reconcile the existing MySQL-backed pages, sections, navigation,
copy, styles/themes, media, slugs, redirects, versions, and approved user
content for the selected runtime. Define in-place versus separate-database
operation, preserve relationships and hashes, rehearse export/import against
disposable data, prove rollback/idempotence, and produce a redacted go/no-go
report. Production cutover and shared-database writes remain out of scope.

Completed: `docs/migration-mapping-matrix.md` and the redacted
`docs/migration-rehearsal-report.md` record the mapping and disposable
rehearsal. QA PASS was posted to GitHub and the issue was closed.

### AH-15 — Provide PostgreSQL persistence compatibility for the Replit target

Status: completed / closed; [GitHub #54](https://github.com/cfornesa/augment-humankind-react-node/issues/54).
Inventory the MySQL-only driver and SQL/schema behavior. Implement the approved
Replit PostgreSQL strategy with equivalent
transactions, locking, upserts, timestamps, JSON, binary media, constraints,
rollback, concurrency, and exact content/style/theme/media reconciliation.
Existing Hostinger MySQL remains authoritative; no production writes or schema
changes are included.

Completed: PostgreSQL runtime selection, `pg` compatibility adapter, mapped
upserts/date arithmetic/error codes, ordered dialect-specific migrations (`0000` through `0004`),
fail-closed guarded migration runner, quoted metadata queries, and dedicated verification
harness (`npm run db:postgres:verify`) are implemented. Full test suite (193 tests), typecheck,
web build, and disposable PostgreSQL verification passed. Report: `docs/postgres-compatibility-report.md`.

### AH-16 — Implement a portable Replit runtime and split frontend/API boundary

Status: COMPLETE / QA PASS / CLOSED; [GitHub #53](https://github.com/cfornesa/augment-humankind-react-node/issues/53).
Operator verified published Replit Cloud Run deployment.
Make the API explicitly Replit-compatible for interface/port, long-running
health checks, production secrets, logs, restart/redeploy, durable media,
scheduled jobs, and rollback. Add a secure explicit API-origin boundary so
same-origin and split-origin deployments can consume the same API without
weakening cookies, CSRF, CORS, OAuth callbacks, public URLs, or downloads.

Completed locally: explicit Replit binding and `.replit` settings, build-time
`VITE_API_ORIGIN` with media/download/OAuth routing, exact-origin CORS/preflight,
cross-origin cookie handling, redacted runtime verification (`npm run replit:verify`),
and full API/web regression checks in `bbb95ec`. Published deployment evidence
was recorded in #53 after the successful Replit Cloud Run deployment. Remaining
schema-gate follow-up is tracked by #64.

### AH-12 — Migration reconciliation and release readiness

Repeatable migration, route-by-route parity, backup/restore, security checks,
browser evidence, and Replit deployment readiness. Domain cutover remains
a separately approved phase. The repository now has a dependency-free
`npm run safety:verify` scan for Git-visible secret and artifact boundaries;
database import/restore, browser, and deployment evidence remain open.

## Residual CMS parity follow-ups — 2026-08-31

The sibling PHP application audit found two additional implementation defects;
both are now criterion-ready GitHub issues and must remain in the backlog:

- FP-17a — [GitHub #49](https://github.com/cfornesa/augment-humankind-react-node/issues/49): complete cross-domain trash restore, purge, and per-domain empty workflows. Implemented and QA-passed on 2026-08-31; GitHub issue closed after focused verification.
- FP-17b — [GitHub #50](https://github.com/cfornesa/augment-humankind-react-node/issues/50): apply persisted public copy, theme tokens, and active theme code in the visitor React runtime. Complete after the approved opaque-origin sandbox/CSP boundary, bounded public-copy projection, deterministic light/dark token application, browser/security regression evidence, and GitHub QA PASS; issue closed.

Distillation evidence and the duplicate report are maintained in
`docs/task-distillation.md` and `docs/full-parity-task-proposal.md`.

## Verification ownership

PM maintains scope and acceptance evidence. Engineers implement only approved
tasks and document decisions. QA verifies migration, API, browser,
accessibility, security, and failure-path evidence. The main session remains
the orchestrator and must read the root guidance plus relevant memory topics.

## Public PHP visual-parity corrective batch — 2026-09-08

The owner supplied current production screenshots and requested a fresh
read-only comparison with the PHP reference. This is new corrective work after
the earlier parity issues closed; the closed records are retained as historical
evidence and are not reopened.

| Order | Issue | Route/surface | Status | Evidence and next action |
|---:|---|---|---|---|
| 1 | [#83](https://github.com/cfornesa/augment-humankind-react-node/issues/83) | Home-page shell (`/`) | DONE | Implemented in `08166be` (PHP-style icon trigger with a single Sign in choice; generic Site content/Published pages fallback removed). QA PASS recorded on the issue on 2026-09-09 with 1440×900/375×812 rendered evidence against a disposable local parity database. GitHub issue closed 2026-09-09. |
| 2 | [#84](https://github.com/cfornesa/augment-humankind-react-node/issues/84) | Portfolio gallery (`/portfolio`) | DONE | Implemented in `e500639` (neutral geometry-preserving placeholder, token-styled title/Browse-all links, uniform 4:3 thumbnail geometry across all four sections). QA PASS recorded on the issue on 2026-09-09 with rendered/computed-style evidence; one non-blocking test-robustness note left for backlog awareness. GitHub issue closed 2026-09-09. |
| 3 | [#85](https://github.com/cfornesa/augment-humankind-react-node/issues/85) | Ordinary piece detail (`/pieces/:id`) | DONE | Implemented in `0f9c217` (stage → one Embed → current-version context → Versions order; duplicate Copy embed and outer Download complete piece removed; escaped-title iframe snippet). Initial QA pass on 2026-09-09 returned a FAIL: `0f9c217` inverted an unrelated `isolatedRoute` guard, wrongly showing a "View piece details" link on the isolated `/embed/` and `/immersive/` runtime-failure fallback (out of scope for this issue, contrary to `user-directed-parity-adaptations.md`). Fixed in `6cac8c7` (2-line revert); re-verified live on all three routes and QA PASS recorded. GitHub issue closed 2026-09-09. |

All three were `implementation-defect` items, routed to stage 2a mechanical
after PM grooming, and are now closed. Existing memory topics
`legacy-product-contracts.md`, `accessibility-and-browser-evidence.md`,
`media-and-runtime-lifecycle.md`, and `public-detail-loading-boundary.md`
carried the durable constraints, and `user-directed-parity-adaptations.md`
records the shipped adaptations plus the #85 isolated-route regression lesson.
See `docs/task-distillation.md` for the complete manifest, duplicate report,
verification boundaries, and closure contracts.

Two non-blocking discoveries surfaced during #85's QA remain as separate,
unimplemented backlog items and are not covered by this closure: the
runtime-failure fallback copy on the ordinary `/pieces/:id` route still reads
"Try the detail page" while linking back to the same page the visitor is
already on, and `PortfolioView` in `apps/web/src/main.tsx` retains a second,
genuinely unreachable `pieceRoute` ternary branch (dead code, no behavior
change) that could be removed in a future mechanical cleanup pass.

## Discovery — CI infrastructure gap found during FP-21 readiness gate — 2026-09-09

The stage-5 production-readiness pass for the FP-21 batch checked GitHub
Actions history (not required by the FP-21 issues themselves) and found the
`quality` job in `.github/workflows/ci.yml` has failed on every one of the
last 5 pushes to `main` (through `c409b19`, before any FP-21 commit was
pushed), always at the same `development-smoke` step inside `npm run
release:verify`. Every other CI check (`typecheck`, `api-tests`,
`web-tests`, `web-build`, `repository-safety`, `discovery-inventory`) passes
in the same runs, and the equivalent local check (`npm run dev:verify`)
passes locally. This is a pre-existing CI/workflow defect, unrelated to and
not caused by the FP-21 batch.

- **Status:** DONE. GitHub issue [#86](https://github.com/cfornesa/augment-humankind-react-node/issues/86) closed 2026-09-09.
- **Root cause, confirmed (not hypothesis):** CI has no `.env` (gitignored,
  never committed); the root `dev` script's strict `node --env-file=.env`
  errors immediately (exit 9, `not found`) when the file is absent, so the
  `dev` child died on startup in CI and `scripts/verify-dev.mjs` spent its
  full 30s polling a server that never started — matching the observed
  ~30.3s failures exactly. Reproduced independently in QA by moving this
  session's real local `.env` aside and re-running `npm run dev:verify`.
- **Fix:** `5933714` — switched the root `dev` script to
  `node --env-file-if-exists=.env` (available since Node 20.19, matching the
  `engines` floor and CI's pinned `node-version: 20`), and updated/extended
  `scripts/dev-launcher.test.mjs`. QA PASS recorded on the issue; two files
  touched, no `.env`/credential added, no other CI job/step changed.
- **Push and CI confirmation:** all five local commits
  (`08166be`, `e500639`, `0f9c217`, `6cac8c7`, `5933714`) pushed to
  `origin/main` on 2026-09-09 with explicit user authorization. Resulting
  run [`34323852456`](https://github.com/cfornesa/augment-humankind-react-node/actions/runs/34323852456)
  passed both jobs: Quality and Smoke Verification green in 52s (including
  the previously-failing `Run release verification smoke` step), PostgreSQL
  Persistence Verification green in 41s. This is also the first CI run to
  cover the FP-21 batch's own commits, which had no CI evidence until now.
- **Published-revision confirmation — 2026-09-09:** the user confirmed a
  manual Replit republish. `PUBLISHED_APP_URL=https://augmenthumankind.com
  npm run smoke:published` returned `{"ok":true}` with all six required
  probes (`/`, `/health`, `/health/database`, `/api/site`,
  `/api/navigation`, `/api/pages`) at HTTP 200 and no failure
  classifications. Read-only Chrome inspection of the live published origin
  (credential-free, no interaction beyond navigation/DOM read) confirmed all
  three FP-21 fixes are live: `/` shows the single icon-trigger account
  control (`<button aria-label="Open sign-in menu">`) and no generic
  "Published pages"/"Site content" block; `/portfolio` shows all 11
  thumbnails at a uniform 384×288 with no "unavailable" text and all four
  token-styled Browse-all links; `/pieces/123` (the exact route named in the
  original bug report) renders title → stage → one `Embed` control →
  current-version context → Versions, with zero `Copy embed` and zero
  `Download complete piece` controls in the DOM. Published-revision
  verification is complete for this batch.

## Public art corrective distillation — 2026-09-10

Owner-supplied production screenshots and a fresh read-only PHP/reference
comparison produced four new, closure-sized issues. Closed #84, #85, and #76
remain immutable historical evidence; none is reopened. This is a
distillation-only record: no application source, product tests, PHP reference,
or production data was modified.

| Order | Issue | Route/workflow | Class | Dependency / routing | Status and next action |
|---:|---|---|---|---|---|
| 1 | [#87](https://github.com/cfornesa/augment-humankind-react-node/issues/87) | `/portfolio`: visible semantic card headings and the `Before AI` child-exhibit thumbnail fallback. | implementation-defect | Requires a bounded public-data projection decision; stage 2b complex. | PROPOSED. PM must decide/document the minimum public list payload before engineering. |
| 2 | [#88](https://github.com/cfornesa/augment-humankind-react-node/issues/88) | Shared public art controls: accessible share overlay plus one Embed action across piece, platform/native collection, and exhibit routes. | implementation-defect | Independent; stage 2a mechanical after PHP post-overlay contract is cited. | PROPOSED. PM grooms the route/action matrix and focus/clipboard behavior. |
| 3 | [#89](https://github.com/cfornesa/augment-humankind-react-node/issues/89) | Public post/exhibit/collection detail rich-text headings and links. | implementation-defect | Independent, but external-link policy is a required security decision; stage 2a mechanical after approval. | PROPOSED. PM identifies fixtures and asks the external-link-policy question if needed. |
| 4 | [#90](https://github.com/cfornesa/augment-humankind-react-node/issues/90) | `/immersive/collections/:slug`: primary collection load independent from shared/optional requests and truthful recovery. | implementation-defect | Independent; stage 2b complex due async error-boundary behavior. | PROPOSED. PM grooms the request/fallback matrix before engineering. |

### Evidence, duplicates, and blockers

- **#87:** live `before-ai` data has no collection thumbnail, while its sole
  active exhibit has `/media/144`; the portfolio list omits the child data
  needed by the existing fallback helper. This is not a duplicate of closed
  #84’s placeholder geometry/token work. No production data write is
  authorized or needed for the proposed safe projection.
- **#88:** React currently renders `Copy embed` on collection/exhibit
  surfaces and converts native-share cancellation into `Share was cancelled.`;
  pieces currently omit Share due #85’s prior contract. Owner direction now
  supersedes that contract, so #85 remains closed and #88 owns the correction.
  No external sharing vendor is proposed.
- **#89:** public detail descriptions are often rendered as plain `<p>` text
  despite the existing sanitizer, and that sanitizer drops external links.
  The exact PHP authored-link policy is a security/public-behavior decision;
  this is a decision-boundary, not an implementation blocker for unrelated
  #87/#88/#90 work.
- **#90:** the reported painful-growth immersive error was not reproduced in
  a fresh production browser read: the route rendered all four items and the
  platform API returned 200. The report remains actionable because the broad
  `Promise.all`/generic catch can still hide a valid primary collection after
  any unrelated shared request failure. Closed #76 covered endpoint fallback,
  not this failure boundary.

**Selected next issue:** #90, after PM grooming. It has the highest
user-facing failure severity, a fixed production record, a finite mocked
request matrix, and no pending policy or production-data decision.

## Backlog-session reconciliation — 2026-09-10

Authenticated GitHub reconciliation for this backlog session reports #87, #88,
and #89 as the complete open issue set. Issue #90 is already remotely closed
with state reason `completed`; the stale proposal above is retained as
historical distillation evidence and is not reopened or processed again.

The closure-ready order is #88 first, followed by #87 and #89. The owner has
approved the bounded public list projection for #87 and the safe authored-link
policy for #89; both decisions are documented below and in their GitHub issue
comments.

## Issue #88 PM grooming — 2026-09-10

**Status:** GROOMED; ready for stage 2a mechanical implementation.

**PHP source-of-truth:** The legacy post action markup is in
`legacy/public/app/views/blog/_post-card.php:83-94` and
`legacy/public/app/views/blog/show.php:81-92`: one `Embed` action and one
`Share` action carry the canonical post title/path. The exact share overlay is
created in `legacy/public/assets/js/main.js:1168-1214`: a `<dialog>` with
X/Twitter, Bluesky, LinkedIn, Facebook, Copy link, and Close; button and
backdrop close handlers; canonical title/URL binding; and `showModal()`. Its
visual contract is `legacy/public/assets/styles.css:2178-2199`. The rewrite
must adapt this contract for art content and must not copy the PHP's
unannounced clipboard failure or focus limitations.

**Fixed route/action matrix:**

| Fixture and entry route | Canonical title/URL | Share | Embed action and exact target |
|---|---|---|---|
| Beating HeART, `/pieces/123` | API title; `/pieces/123` | X, Bluesky, LinkedIn, Facebook, Copy link | Yes; one disclosure/overlay; `/embed/pieces/123` |
| Painful Growth, `/collections/painful-growth-mistral-vibe` | API title; `/collections/painful-growth-mistral-vibe` | Same five options | Yes; one disclosure/overlay; `/immersive/collections/painful-growth-mistral-vibe?embed=1` |
| Before AI, `/portfolio/collection/before-ai` | API title; `/portfolio/collection/before-ai` | Same five options | **Unavailable** unless a verified native-collection isolated route exists; do not emit `/embed/collections/...` or another dead URL |
| The Emerging, `/portfolio/exhibit/the-emerging` | API title; `/portfolio/exhibit/the-emerging` | Same five options | Yes; one disclosure/overlay; `/immersive/exhibits/the-emerging` |

For every row, Share opens an in-app accessible overlay at 1440×900 and
375×812. It shows the exact canonical title and URL, the five named options,
Close, and an accessible live status for copy success/failure. Escape,
backdrop, and Close dismiss it; focus moves into the overlay, is trapped while
open, and returns to the Share trigger. A rejected/cancelled native
`navigator.share()` promise, if that optional path is offered, must not render
`Share was cancelled.` The overlay works when native Web Share is absent.

For every supported Embed row, exactly one visible `Embed` entry point opens
the code disclosure/overlay, where route-resolved iframe code is visible and
has a copy fallback. There is no standalone `Copy embed`, `Copy embed code`,
or duplicate Embed control. Native collection has a truthful unavailable state
rather than an invented route. In-stage immersive/VR controls remain separate.

**Verification contract:** Add focused web coverage and run
`node --import tsx/esm --test apps/web/src/share-surface.test.ts apps/web/src/piece-surface.test.ts apps/web/src/public-catalog.test.ts`,
then the full gate `npm run check`. QA runs the dev server and records Chrome
evidence at exactly 1440×900 and 375×812 for all four fixtures: open Share;
verify title, canonical URL, five options, and focus; activate Copy link and
inspect the live status; close with Close, Escape, and backdrop; open Embed
where supported; copy/select the exact route; and assert no forbidden label.
The native-collection row must show unavailable and no dead embed URL. Record
screenshots plus console and clipboard/native-share fallback behavior. This
repository has no browser-automation harness, so the Chrome-pane run is the
current QA evidence boundary, not a user-operated prerequisite.

**Out of scope:** new social-network/vendor integrations, analytics,
server-side share services, schema/API changes, new public routes, native
collection route creation, blog-post action changes, runtime/immersive loading
resilience (#90), and authored-rich-text/link policy (#89). `legacy/` remains
read-only. No dependency is added.

**Routing and handoff:** Stage 2a mechanical (shared React composition,
existing browser APIs, CSS, and focused interaction tests). Stop and return to
PM if implementation needs a new public route/API, dependency, or native-
collection data projection. No blocker remains. Owner: stage-2a engineer.
Next action: implement this matrix, run the focused command, and hand the
issue-scoped diff to QA. GitHub issue:
https://github.com/cfornesa/augment-humankind-react-node/issues/88.

### Backlog-session transaction result — #88

Status: **QA PASS / closed**. PM
grooming completed and the issue-scoped implementation is committed in
`184b9c5`, with Escape-close and embed-query follow-ups in `441e3a3` and
`d41229a`. Focused web tests (26) and `npm run check` pass. Disposable
PostgreSQL-backed browser checks verified the four route behaviors, including
the corrected platform-collection query target and truthful native-collection
unavailability. Active Chrome evidence was captured at exactly 1440×900 and
375×812 for all four routes, including Share, Copy link, Escape-close,
supported Embed targets, and truthful native-collection Embed unavailability.
Known browser-console noise was limited to a Three.js deprecation and
extension messaging; no application-origin functional failure was observed.

### Backlog-session transaction results — #87 and #89

- **#87:** `QA PASS / closed`. Owner approved the minimum bounded
  list projection: first active child thumbnail type/value only. API and UI
  changes are covered by API tests, the full gate, and exact 1440×900 and
  375×812 Chrome checks showing `Before AI` with `/media/144` and its semantic
  title/link.
- **#89:** `QA PASS / closed`. Owner approved safe `http:`/`https:` authored
  links, same-origin local rendering, and cross-origin links forced to `_blank`
  with `noreferrer noopener`; unsafe protocols and external media remain
  blocked. An isolated disposable fixture supplied authored headings and links
  for the published post, `The Emerging`, and `Before AI` surfaces at exact
  1440×900 and 375×812; the fixture was removed and the database restored.

No follow-up issue was created because the approved decisions were within the
existing issue contracts.

### Session-completion reconciliation — 2026-09-11

The final authenticated GitHub query returned zero open issues. #87, #88, and
#89 are all closed with completed state reasons; the worktree is clean and the
final `npm run check` gate passed. The backlog and memory records are
reconciled, with no new actionable follow-up issue discovered.

Batch completion remains **INCOMPLETE** only because the mandatory stage-5
production-readiness gate could not run: Claude Opus 5 is unavailable and the
workflow forbids substituting another model. This is a readiness-assessment
boundary, not an open child issue or a reason to reopen the completed issues.

The first post-session `npm run check` attempt had one transient 401 in the
feature-flag health test. The named test, the full API suite, and a subsequent
end-to-end `npm run check` all passed; this was classified as a
non-actionable test-run flake with no new issue created.

### Stage-5 readiness gate — corrected and run — 2026-09-10

The "Opus 5 unavailable" block above was a false blocker: `DISPATCH.md`'s
detailed stage-5 section and `.agents/skills/_shared/HANDOFF-CONTRACT.md`
already rostered **Claude Opus 5 or Claude Sonnet 5** as co-equal owners of
this gate (matching the precedent already recorded in
`docs/production-readiness-report.md` for the #83–#85 batch), but the
summary-table rows in `DISPATCH.md` and `HANDOFF-CONTRACT.md`, plus prose in
the `production-readiness`, `backlog-session`, and `session-completion`
skill files (both `.agents/skills/` and `.claude/skills/` mirrors), had
drifted to Opus-5-only wording. That drift is corrected in this session, and
`.agents/memory/multi-service-stage-provenance.md` now records the
co-equal-roster rule explicitly to prevent recurrence.

**Readiness gate result — run as Claude Sonnet 5, Medium effort (rostered,
not a substitution):**

- Issue manifest: GitHub reports 0 open issues; #87, #88, #89 are CLOSED with
  recorded `## QA: PASS` evidence, matching the ledger in
  `docs/task-distillation.md`'s backlog-session transaction ledger.
- Local verification: `npm run check` (typecheck, full test suite, build,
  repository-safety verify, discovery-inventory verify) passes end to end,
  0 failures across the launcher, API, and web suites.
- Worktree: 10 commits ahead of `origin/main`, unpushed, plus this session's
  documentation-only routing fix (no `apps/web`/`apps/api` code touched).
  Nothing destructive or production-affecting was run.
- Provenance audit: the backlog-session ledger for #87/#88/#89 records a
  stage owner for every stage with substitutions flagged (see
  `docs/task-distillation.md`'s "Stage provenance ledger"); no second-opinion
  stage was credited to the model that wrote the diff.
- No new actionable follow-up issue was discovered during this gate.

**Verdict: READY WITH CAVEATS.** The codebase, tests, and closed-issue
evidence are production-ready by this repository's local gates. The only
open item is operational, not code-related: 10 commits sit unpushed on
`main`. Pushing and any subsequent Hostinger/Replit republish step remain
outside this gate's scope and require the user's explicit request per
AGENTS.md's Git-operation and manual-republish-handoff rules.

### Post-publish live verification and discovery-gate finding — 2026-09-10

The user confirmed the pushed revision (`259d9d0`, 11 commits including the
stage-5 routing-drift fix) was synced and republished. Ran the
`post-publishing` workflow: `PUBLISHED_APP_URL=https://augmenthumankind.com
npm run smoke:published` passed all six required probes (`/`, `/health`,
`/health/database`, `/api/site`, `/api/navigation`, `/api/pages`, all HTTP
200). Live Claude-in-Chrome verification at 1440×900 against the exact #87,
#88, and #89 fixtures confirmed all three hold on the published site:

- **#87**: `/portfolio` shows `Before AI` with a real child-exhibit thumbnail,
  semantic heading, and link to `/portfolio/collection/before-ai`.
- **#88**: `/pieces/123` Share overlay matches spec exactly (title, canonical
  URL, five options, Copy-link live status, Escape-close with focus return
  to trigger); Embed disclosure shows the exact route-resolved iframe snippet
  with one Copy-embed-code fallback, no duplicate controls. Platform
  collection (`/collections/painful-growth-mistral-vibe`) Share/Embed and
  native-collection (`/portfolio/collection/before-ai`) truthful "Embed
  unavailable" inert state both verified live.
- **#89**: `/portfolio/exhibit/the-emerging` renders authored rich-content
  headings/paragraphs correctly, with the safe external link intact.

**Discovery-gate finding — filed as
[#91](https://github.com/cfornesa/augment-humankind-react-node/issues/91):**
live verification of #88's Embed target for platform collections
(`/immersive/collections/painful-growth-mistral-vibe?embed=1`) surfaced that
the isolated route renders a flat 2D carousel/stage (title, prev/next arrows,
one static thumbnail, tab-strip linking out to each item's own `/pieces/N`)
rather than the full Three.js walk-through gallery
(`legacy/algorithms/ImmersiveGallery.md`,
`legacy/public/assets/js/immersive-gallery.js`,
`legacy/public/app/views/immersive/collection.php`) the PHP source app
provides for the same route shape. `/immersive/pieces/:id` (individual piece)
was confirmed correct — it renders the live 3D/interactive canvas — so the
gap is specific to the collection/exhibit aggregate view. This is a
capability gap predating #88 (which only wired the Embed button to this
pre-existing route from #76), not a regression #88 introduced. No duplicate
existed in GitHub or this file; filed as a new `PROPOSED` issue pending PM
grooming — implementation is explicitly out of scope for this filing.

**Second discovery-gate finding — filed as
[#92](https://github.com/cfornesa/augment-humankind-react-node/issues/92):**
the user separately flagged that authored rich-content links render as
browser-default blue/underline instead of matching surrounding text color.
Confirmed live on `/portfolio/exhibit/the-emerging`'s "Experience full
interactivity here" link, and root-caused against
`legacy/public/assets/styles.css:282-284`'s global `a { color: currentColor;
}` rule, which has no equivalent anywhere in `apps/web/src/styles.css`. Not a
duplicate of #84 (portfolio-card links only) or #89's QA (verified
target/rel safety, not color). Filed as a new `PROPOSED` issue; no fix
applied in this pass per the discovery-gate's implementation boundary.

### Groomed closure contracts — 2026-09-10

The two currently open issues were reconciled against GitHub, the current
worktree, and the legacy source. No duplicate issue or durable memory topic
was found. Issue #92 is first; #91 follows independently after #92 closes.

| Issue | Entry point / fixture | Acceptance boundary | Routing / status |
|---|---|---|---|
| [#92](https://github.com/cfornesa/augment-humankind-react-node/issues/92) | `/portfolio/exhibit/the-emerging` with its seeded authored rich-content link | `.rich-content a` uses `currentColor` in rest/visited/hover, retains underline, has visible focus, and leaves intentional nav/button/card/runtime link tokens unchanged. Focused web regression plus `npm run check`, browser evidence at 1440x900 and 390x844. | Stage 2a mechanical; GROOMED. |
| [#91](https://github.com/cfornesa/augment-humankind-react-node/issues/91) | `/immersive/collections/painful-growth-mistral-vibe?embed=1`, one native collection fixture, one exhibit fixture | Isolated routes render ordered wall surfaces with deterministic three-live desktop/one-live narrow budgets, still previews, keyboard/pointer selection, bounded fallbacks, stable geometry, and no shell/footer/detail link. Sound, tilt, downloads, external CDN/module loading, and wholesale PHP toolbar parity are out of scope. Focused web tests plus browser evidence at 1440x900 and 390x844, then `npm run check`. | Stage 2b complex; GROOMED. No new dependency/API/schema/URL change. |

Distillation gate passed. The current clean `main` worktree is preserved; no
product source or product tests were changed during scoping.

### Backlog-session reconciliation — 2026-09-10

| Issue | State | Commit | QA / next action |
|---|---|---|---|
| [#92](https://github.com/cfornesa/augment-humankind-react-node/issues/92) | CLOSED / completed | `bf88f55` | `## QA: PASS`; CSS and focused/full checks passed. No remaining action. |
| [#91](https://github.com/cfornesa/augment-humankind-react-node/issues/91) | CLOSED / completed | `8130385`, `008cb72` | `## QA: PASS` posted to GitHub; all acceptance criteria checked and issue closed as completed. Fixed-viewport browser QA covers platform/native/exhibit wall surfaces, responsive live budgets, no horizontal overflow, interaction, isolation, and bundled Three.js runtime imports. |

The two-issue batch is complete. Overall production readiness remains subject
to the broader codebase verification boundaries recorded in the readiness
report; session completion records those as hand-offs rather than reopening
the completed issues.

### Post-publish discovery — 2026-09-11

The user confirmed republish of `https://augmenthumankind.com`. Credential-free
published smoke passed all required probes. Browser inspection found two new,
distinct production follow-ups; both were created as criterion-ready GitHub
issues and are intentionally not implemented in this distillation pass:

| Issue | State | Entry point | Classification / next action |
|---|---|---|---|
| [#93](https://github.com/cfornesa/augment-humankind-react-node/issues/93) | OPEN / PROPOSED | `/immersive/collections/painful-growth-mistral-vibe?embed=1` | `implementation-defect`: published P5 runtime is blocked by aggregate-route CSP `unsafe-eval`; implement route-scoped policy/bootstrap fix, then run fixed desktop/mobile browser QA. Stage 2b complex/security. |
| [#94](https://github.com/cfornesa/augment-humankind-react-node/issues/94) | OPEN / PROPOSED | `/immersive/pieces/50?embed=1` | `implementation-defect`: deployed Three.js module graph fails because `OrbitControls.js` references an absent bundled helper path; complete the local asset graph, then run fixed desktop/mobile browser QA. Stage 2b complex/runtime infrastructure. |

Duplicate audit: #93 is not a duplicate of closed #91 (aggregate wall
composition) or closed #74 (ordinary piece runtime); #94 is not a duplicate of
closed #74 because its Three.js coverage was explicitly unverified there, and
not a duplicate of #91 because it is the individual runtime asset graph.
The new comment batch was separately checked against #76, #87, #89, and #91.
Those closed issues remain immutable; the current published evidence is
captured as three new follow-ups:

| [#97](https://github.com/cfornesa/augment-humankind-react-node/issues/97) | OPEN / PROPOSED | `/immersive/exhibits/the-emerging` | `implementation-defect`: the selected “The Emerging” card renders `Preview unavailable.` despite the exhibit detail exposing a public authored interactivity link. Restore a safe thumbnail/preview when usable media exists, with a truthful accessible fallback otherwise. Stage 2b if media projection is required, otherwise 2a. |
| [#95](https://github.com/cfornesa/augment-humankind-react-node/issues/95) | OPEN / PROPOSED | `/portfolio/exhibit/the-emerging` | `implementation-defect`: the exhibit stage requires the Fullscreen button instead of presenting as a viewport-filling stage by default. The issue explicitly excludes automatic browser fullscreen permission requests. Stage 2a unless the existing media contract changes. |
| [#96](https://github.com/cfornesa/augment-humankind-react-node/issues/96) | OPEN / PROPOSED | `/portfolio/exhibit/the-emerging` | `accessibility-defect`: `h2#portfolio-heading` and `h3#comments-heading` compute as dark purple on the dark theme and blend into the background. Restore WCAG 2.2 AA contrast without changing authored content or unrelated tokens. Stage 2a. |

The next newly discovered issue is #97, followed by #95 and #96 as independent
detail-surface work. Existing #93 and #94 remain ahead in the broader queue;
these three new issues must each pass PM → engineer → QA → reconciliation
before closure. No product source or product tests were changed during this
distillation pass.

### Session-completion report — 2026-09-10

Project: `cfornesa/augment-humankind-react-node`. Manifest: the current
two-issue distillation entry above, reconciled against GitHub.

Batch rollup: discovered 2; completed 2; blocked 0; dependency-blocked 0;
handed-off 0; missing terminal status 0. GitHub has no remaining open issues.

Issue terminal evidence: #92 is closed/completed with QA PASS and commit
`bf88f55`; #91 is closed/completed with checked criteria, QA PASS comment, and
commits `8130385`/`008cb72`. No follow-up issue was created or silently omitted.

Final verification: `npm run check` passed; fixed browser evidence passed for
the requested immersive routes at 1440x900 and 390x844. Local, browser, and
production evidence are kept separate. The only remaining handoff is release
publication of the eight unpushed local commits; no push was requested.

Routing audit: every processed issue has recorded scoping, implementation,
optional second-opinion, QA, and readiness provenance. Roster substitutions
are explicitly flagged; no second-opinion pass was credited. Readiness ran
under the user's explicit GPT-5.6 Luna exception, not the unavailable Claude
Sonnet 5/Opus 5 roster.

### Owner confirmation — 2026-09-11

The owner’s home-page browser comment confirms #101’s contract: the large
`LOCAL-FIRST REWRITE` / `Augment Humankind` / `See More` hero is retained on
`/` and must not appear on non-home routes. No new issue was created.

The owner also confirmed that complete-collection download/export is deferred
until the required Three.js immersive gallery is rectified. This dependency is
recorded on #105 and does not create a separate download issue; closed #32
remains historical export parity.

The `/blog/categories` browser comment is covered by #99’s sitewide
typography/contrast scope. Its representative route list and category-card
evidence were updated; no duplicate issue was created.
## Current active four-issue scope — 2026-09-12

The owner directed a new sequential batch for #94, #97, #102, and #105 after
remote synchronization. GitHub issue bodies were re-groomed against the PHP
source-of-truth rather than the prior narrower descriptions.

| Issue | Scope | Dependency order | Terminal target |
|---|---|---|---|
| [#94](https://github.com/cfornesa/augment-humankind-react-node/issues/94) | Opaque-sandbox-compatible local Three.js module graph and runtime response policy for individual and gallery mounts | First | Every supported Three.js piece renders; no CDN, `allow-same-origin`, or new vendor |
| [#97](https://github.com/cfornesa/augment-humankind-react-node/issues/97) | PHP-compatible structured exhibit preview precedence and truthful fallback | Independent; before readiness | Explicit thumbnail → image source → video poster; no rich-text URL scraping |
| [#102](https://github.com/cfornesa/augment-humankind-react-node/issues/102) | Public collection detail slideshow/stage for all four ordered Painful Growth items | After #94 for full supported-runtime acceptance | P5/C2/Three.js/SVG all represented, selectable, and rendered through intended paths |
| [#105](https://github.com/cfornesa/augment-humankind-react-node/issues/105) | PHP-style immersive wall gallery for all four ordered items, including bounded progressive activation | After #94; coordinated with #102 | Every supported item receives intended runtime in non-embed and embed route pair |

Authoritative PHP references: `legacy/public/app/views/collections/show.php`,
`legacy/public/app/views/immersive/collection.php`,
`legacy/public/assets/js/immersive-gallery.js::mountExhibitWall()`,
`legacy/public/app/views/portfolio/exhibit.php`, and
`legacy/public/app/models/Exhibit.php::{resolvedMediaItems,previewImage}`.

Stage routing: #94, #97, #102, and #105 are stage 2b complex/runtime issues.
The current orchestrator performs substituted implementation and QA passes
only if the rostered external services are unavailable; the substitution must
remain explicit in the backlog-session ledger. No implementation has started
in this new batch.

## Piece-stage camera/steering/header parity distillation — 2026-09-22

Graph run coordinated with `cfornesa/ai-dev-tools-zoomcamp-1` #728–#738.
Owner scope: **this session ends at task-distillation** (no engineering).
Downloads and immersive views get the same toolset as the web page, minus
controls that make no sense there. Run by Claude Opus 5.5 in the
ai-dev-tools-zoomcamp-1 session; evidence from the owner's Chrome, real camera.

### Proposed follow-up — authenticated unique figure/scene authoring workflow

- [#112](https://github.com/cfornesa/augment-humankind-react-node/issues/112)
  `Authenticated authoring workflow: create and render a unique figure or scene`
  — `CLOSED` after the #107 → #108 → #109/#110 transaction completed.
- Goal: use the real authenticated authoring flow against a disposable local
  PostgreSQL database to create one distinctive figure or scene, exercise
  proposal/preview/edit/diff/approval/persistence, and verify the resulting
  piece renders correctly on `/pieces/:id`.
- Evidence: authenticated browser authoring created disposable piece 124,
  exercised proposal/preview/edit/diff/approval/atomic persistence, rendered a
  distinct indigo standing figure with a gold orbit, and was cleaned up through
  the admin delete route. No production data was changed.

### Proposed follow-ups — shell identity/navigation and piece toolbar parity

- [#113](https://github.com/cfornesa/augment-humankind-react-node/issues/113)
  `Public shell identity and navigation parity` — `CLOSED`; verified against
  configured site identity and ordered navigation items during browser QA.
- [#114](https://github.com/cfornesa/augment-humankind-react-node/issues/114)
  `Piece toolbar camera affordance and visual parity` — `CLOSED`; verified the
  compact icon trigger, hover/focus tooltips, and camera lifecycle in desktop
  and mobile Chrome.

| Order | Issue | Scope | Routing | Depends on | Status |
|---|---|---|---|---|---|
| 1 | [#107](https://github.com/cfornesa/augment-humankind-react-node/issues/107) | `/pieces/:id` Piece controls + full-stage camera view + opacity | 2b | option 2 approved: PHP-compatible `allow-scripts allow-same-origin` piece runtime | CLOSED — commit `3ea3d2b`; QA PASS, responsive Chrome evidence, GitHub reconciliation complete |
| 2 | [#108](https://github.com/cfornesa/augment-humankind-react-node/issues/108) | `/pieces/:id` Steer the piece + Reset view | 2b | #107 | CLOSED — commit `7826768`; QA PASS, real A-Frame Chrome hand-tracking evidence, GitHub reconciliation complete |
| 3 | [#109](https://github.com/cfornesa/augment-humankind-react-node/issues/109) | `/immersive/pieces/:id` same toolset | 2b | #107, #108 | CLOSED — commit `dade49e`; QA PASS, desktop/mobile Chrome evidence, GitHub reconciliation complete |
| 4 | [#110](https://github.com/cfornesa/augment-humankind-react-node/issues/110) | Full ZIP minus Download; Non-Camera ZIP isolation | 2b | #107, #108 | CLOSED — commit `a89e2bb`; QA PASS, extracted full/non-camera ZIP Chrome evidence, GitHub reconciliation complete |
| 5 | [#111](https://github.com/cfornesa/augment-humankind-react-node/issues/111) | header logo alignment + nav styling | 2a | — | CLOSED — commit `815518f`; QA PASS and GitHub reconciliation complete |
| 6 | [#113](https://github.com/cfornesa/augment-humankind-react-node/issues/113) | Public shell identity and complete ordered navigation | 2b | — | CLOSED — commit `710002d`; QA PASS, configured identity and desktop/mobile Chrome evidence, GitHub reconciliation complete |
| 7 | [#114](https://github.com/cfornesa/augment-humankind-react-node/issues/114) | Piece toolbar camera icon affordance and visual parity | 2a | #107, #108 | CLOSED — commit `a56bfd9`; QA PASS, desktop/mobile Chrome evidence, tooltip and camera lifecycle verification, GitHub reconciliation complete |
| 8 | [#112](https://github.com/cfornesa/augment-humankind-react-node/issues/112) | Authenticated authoring workflow: create and render a unique figure or scene | 2b | #107, #108, #109, #110 | CLOSED — authenticated disposable PostgreSQL authoring/render evidence, admin-route cleanup, full checks passed, GitHub reconciliation complete |

Key finding: the PHP reference allowed camera use because
`legacy/public/app/helpers/piece-render.php::piece_render_iframe()` uses
`sandbox="allow-scripts allow-same-origin"` on a `srcdoc` frame. The owner
approved that boundary for the regular piece runtime to prioritize functional
PHP parity. The former #94 opaque-sandbox constraint remains applicable to
custom theme and other untrusted runtimes, but is superseded for this scoped
piece-runtime exception. Safeguards are tracked in `DECISIONS.md` and
`docs/security-model.md`.
Duplicates: #15, #33 (closed) covered permission states only, not overlay or
steering; kept as history. #111 completed its independent transaction and
closed after local automated and browser QA. #110 completed its portable export
transaction with a vendored runtime, direct camera lifecycle, and explicit
camera-free variant. #113 and #114 are reconciled above. Next action: process
#112 authoring workflow issue is reconciled and closed; no open GitHub issues
remain in the repository backlog.

## Production readiness + session completion — 2026-09-23 (#107–#114)

Gate run by **Claude Opus 5.5** (rostered Opus 5 tier) from the graph peer
session in `ai-dev-tools-zoomcamp-1`. Read-only; no product code changed.

**Readiness result: NOT production-ready: BLOCKED on owner-gated push/Publish (#116) and missing pose-change evidence (#115).**

| Dimension | Result | Evidence |
|---|---|---|
| Local | PASS | `npm run check` exit 0: typecheck; launcher 4/4; API 255 passed / 8 skipped; web 101/101; build; safety and discovery verify (0 mismatches) |
| Approved-browser | PARTIAL → #115 | Real-camera Chrome QA on /pieces/123 and immersive records camera overlay, opacity, mirror, Steer *active*, Reset view; #108's own QA note required a physical hand-move pose change, which was never captured |
| CI | NOT RUN | 26 local commits unpushed; last CI on `origin/main` `89f61fa` succeeded 2026-09-12 |
| Production | FAIL → #116 | Live `index-DfGNeRrf.js` lacks `Camera opacity`, `Steer the piece`, `Reset view`; local build `index-BP-Sr9tp.js` has them |

Rollup: discovered 8 (#107–#114), completed 8, blocked 0, dependency-blocked 0,
handed-off 0, missing-terminal-status 0. New follow-ups (OPEN): #115
(verification-boundary; owner hand in front of camera), #116
(verification-boundary; owner push/Publish).

Routing audit: #107–#111 stage owners and substitutions are recorded in
`.local/tasks/backlog-session-2026-09-22.md`, which is **gitignored**, so the
provenance exists only on this machine (context, not a blocker). **Unrecorded
provenance (not backfilled):** #112, #113, #114 have no stage-owner record in
the ledger, this file, or their GitHub comments.

Next actions: owner approves the push → CI → Replit Publish → #116 live
verification; owner performs the #115 hand-movement check with Claude in Chrome.

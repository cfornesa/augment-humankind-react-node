# Task distillation — current PHP-to-React parity reconciliation, 2026-09-12

## Current open backlog reconciliation — 2026-09-12

Remote `main` is synchronized locally at `75ef003`. #100 and corrective
follow-up #106 have both passed published QA and are closed. The republished
lineage is `9372cc9 → 9ff0013 → 8f6abe0 → 75ef003`; the final checkpoint
commits contain no application-code changes beyond the published asset.

| Order | Issue | Entry point / scope | Dependency | Routing | Status |
|---:|---:|---|---|---|---|
| 1 | [#93](https://github.com/cfornesa/augment-humankind-react-node/issues/93) | Published aggregate immersive collection runtime bootstrap | none | 2b complex/security | CLOSED |
| 2 | [#95](https://github.com/cfornesa/augment-humankind-react-node/issues/95) | `/portfolio/exhibit/the-emerging` viewport-filling stage | none | 2a mechanical frontend | CLOSED |
| 3 | [#96](https://github.com/cfornesa/augment-humankind-react-node/issues/96) | The Emerging heading contrast | none | 2a mechanical style | CLOSED |
| 4 | [#98](https://github.com/cfornesa/augment-humankind-react-node/issues/98) | Public exhibit comment form width | none | 2a mechanical frontend | CLOSED |
| 5 | [#99](https://github.com/cfornesa/augment-humankind-react-node/issues/99) | Representative public typography/contrast system | #96 token ownership | 2a mechanical style | CLOSED |
| 6 | [#100](https://github.com/cfornesa/augment-humankind-react-node/issues/100) | Remove `/contact`, contact links/CTA, and newsletter public surfaces | owner-approved public removal scope | 2b complex/API boundary | CLOSED |
| 7 | [#101](https://github.com/cfornesa/augment-humankind-react-node/issues/101) | Home-only public hero header | none | 2a mechanical shell | CLOSED |
| 8 | [#103](https://github.com/cfornesa/augment-humankind-react-node/issues/103) | `/portfolio` responsive card composition | none | 2a mechanical frontend | CLOSED |
| 9 | [#104](https://github.com/cfornesa/augment-humankind-react-node/issues/104) | Non-embed immersive collection public shell | #105 consumes boundary | 2a mechanical shell | CLOSED |
| 10 | [#106](https://github.com/cfornesa/augment-humankind-react-node/issues/106) | Functional lower-right day/night theme toggle | closed #66/#99; discovered during #100 published QA | 2a mechanical frontend | CLOSED |

All ten issue bodies contain one entry point, finite criteria, exact local
commands, named browser evidence, explicit out-of-scope work, and routing
hints. No duplicate or already-covered issue was found. The batch is ordered
by dependencies and then backlog order. No new issue was created during this
distillation pass.

Owner-approved routing policy for this project (2026-09-12) permits
`GPT-5.6 Luna / Medium` and `Claude Sonnet 5 / documented effort` as project
execution choices at every loop stage. The actual model and any
user-authorized substitution must still be recorded at each handoff; no
unavailable service may be credited with work it did not run. The repository's
governance skill retains its mandatory Stage 5 provenance rule, so a readiness
run by Luna must be labeled as an explicitly authorized project exception.

## Current four-issue transaction — 2026-09-12

The remote `main` state was synchronized locally and merged as `733715f`.
Issues #94, #97, #102, and #105 were rescoped against the PHP source and
updated on GitHub. Local QA is green on commits `c53e6a7`, `c325c62`, and
`3d708d3`; the batch is handed off for push/republish and published browser
verification, not yet terminal-closed.

## Current open backlog reconciliation — 2026-09-11

The authenticated GitHub connector reports thirteen open issues in this
project: #93–#105. The older sections below describe a prior closed batch and
remain historical evidence; they do not override the current open set.

### Criterion-ready batch manifest and order

| Order | Issue | Goal / entry point | Dependencies | Routing | Terminal plan |
|---:|---|---|---|---|---|
| 1 | [#93](https://github.com/cfornesa/augment-humankind-react-node/issues/93) | Aggregate immersive collection runtime bootstrap, published embed route | none | 2b complex/security | local + published browser QA, then close or keep open with blocker |
| 2 | [#94](https://github.com/cfornesa/augment-humankind-react-node/issues/94) | Bundled Three.js helper module graph, published immersive piece | none | 2b complex/runtime | local asset-graph tests + published browser QA |
| 3 | [#95](https://github.com/cfornesa/augment-humankind-react-node/issues/95) | Viewport-filling exhibit stage, `/portfolio/exhibit/the-emerging` | none | 2a mechanical frontend | responsive browser QA |
| 4 | [#96](https://github.com/cfornesa/augment-humankind-react-node/issues/96) | Exhibit heading contrast, same route | none | 2a mechanical style | contrast/browser QA |
| 5 | [#97](https://github.com/cfornesa/augment-humankind-react-node/issues/97) | Immersive exhibit thumbnail, `/immersive/exhibits/the-emerging` | none | 2b unless projection is unnecessary | fixture/browser QA |
| 6 | [#98](https://github.com/cfornesa/augment-humankind-react-node/issues/98) | Full-width public comment form | none | 2a mechanical frontend | responsive browser QA |
| 7 | [#99](https://github.com/cfornesa/augment-humankind-react-node/issues/99) | Sitewide theme typography and contrast | #96 token ownership | 2a mechanical style | representative-route browser QA |
| 8 | [#100](https://github.com/cfornesa/augment-humankind-react-node/issues/100) | Hide contact form when delivery is unavailable | existing readiness signal | 2b complex/API boundary | ready/unavailable browser QA |
| 9 | [#101](https://github.com/cfornesa/augment-humankind-react-node/issues/101) | Home-only public hero header | none | 2a mechanical shell | home/non-home browser QA |
| 10 | [#102](https://github.com/cfornesa/augment-humankind-react-node/issues/102) | Public collection slideshow and thumbnails | #93/#94 where runtime is used | 2b complex runtime composition | fixture/browser QA |
| 11 | [#103](https://github.com/cfornesa/augment-humankind-react-node/issues/103) | Mobile/desktop portfolio card composition | none | 2a mechanical frontend | responsive browser QA |
| 12 | [#104](https://github.com/cfornesa/augment-humankind-react-node/issues/104) | Non-embed immersive public shell | none; #105 consumes shell boundary | 2a mechanical shell | responsive browser QA |
| 13 | [#105](https://github.com/cfornesa/augment-humankind-react-node/issues/105) | Three.js immersive collection gallery | #93 and #94; #104 shell contract | 2b complex runtime/security | fixture/browser QA |

No duplicate issue or already-covered closed issue was found. #93 and #94
own separate runtime prerequisites; #102 and #105 remain separate normal and
immersive collection surfaces; #104 owns only the non-embed shell. No new
issue was created during distillation. Every issue has one entry point,
finite criteria, named out-of-scope work, exact `npm run check` coverage, and
a browser evidence boundary. Published-route criteria cannot be closed from
local evidence alone.

### Stage-owner/provenance baseline

The stage services named by the repository contract are not callable in this
environment. For each issue, the active Codex session will record:

- scoping: `Codex / GPT-5 current session / medium / substituted: yes`;
- implementation: `Codex / GPT-5 current session / medium / substituted: yes`;
- second opinion: `not run` (no independent Mistral-family service exposed);
- QA: `Codex / GPT-5 current session / medium / substituted: yes`;
- readiness: `Codex / GPT-5 current session / medium / substituted: yes`.

The last line is a readiness provenance gap under the skill contract because
the required Sonnet 5/Opus 5 tier is not exposed; readiness will therefore be
reported as blocked rather than called production-ready unless that tier
becomes available.

## Production public-route distillation — 2026-09-07

This read-only pass used visible Chrome against `https://augmenthumankind.com`
and reconciled the resulting evidence with the current worktree, the full
GitHub issue list, closed-issue history, the PHP source contract, and the
existing memory index. Backlog-definition provenance: rostered owner Codex
GPT-5.6 Luna at Medium; actual owner Codex on the available GPT-5 family model
(exact variant/effort not exposed); substituted: yes. No product source,
product tests, production data, authentication state, or legacy source was
changed.

### Complete issue manifest

| Order | Issue / goal | Dependencies | Priority / status | Duplicate / coverage links | Routing hint and exact next action |
|---|---|---|---|---|---|
| 1 | [#79](https://github.com/cfornesa/augment-humankind-react-node/issues/79) apply stored CMS metadata on public page routes | none | P1 / OPEN / criterion-ready | New corrective evidence after closed #24; not a reopen | Stage 2a mechanical/frontend: PM validates the fixed `/bio` contract, then engineer implements document-head synchronization and QA runs local plus published checks. **Exactly one next issue: #79.** |
| 2 | [#80](https://github.com/cfornesa/augment-humankind-react-node/issues/80) preserve labelled select options through the form data boundary | explicit owner approval of the backward-compatible public option shape | P0 / OPEN / decision-blocked | New corrective evidence after closed #21/#62; owns data/API/import validation, not `/contact` UI | Stage 2b complex logic: owner approves the public payload shape; PM updates the API contract; engineer uses disposable PostgreSQL only. |
| 3 | [#81](https://github.com/cfornesa/augment-humankind-react-node/issues/81) restore usable inquiry-type choices on `/contact` | #80 QA PASS and reconciled | P0 / OPEN / dependency-blocked | New route-only corrective issue; closed #21 remains immutable | Stage 2a mechanical/frontend: after #80, render the five labelled choices and a bounded zero-option failure state, then browser QA without sending a real inquiry. |
| 4 | [#72](https://github.com/cfornesa/augment-humankind-react-node/issues/72) public catalog/listing parity | none | P0 / OPEN | Existing coverage for thumbnails, bounded cards, loading/error states, and archive controls | Stage 2a frontend; continue its existing PM → engineer → QA transaction after the selected issue terminalizes. |
| 5 | [#73](https://github.com/cfornesa/augment-humankind-react-node/issues/73) collection/exhibit detail presentation | #72 conventions | P0 / OPEN | Existing coverage for The Emerging ordering | Stage 2a frontend; preserve its current criterion-ready contract. |
| 6 | [#74](https://github.com/cfornesa/augment-humankind-react-node/issues/74) ordinary piece runtime/stage parity | none | P0 / OPEN | Existing coverage for action hierarchy, runtime readiness, context, and final Versions placement | Stage 2a frontend/runtime; reverify current implementation claims before QA. |
| 7 | [#75](https://github.com/cfornesa/augment-humankind-react-node/issues/75) isolated piece routes | #74 runtime boundary | P0 / OPEN | Existing coverage for `View piece details` and Site-content leakage | Stage 2a frontend/runtime after #74. |
| 8 | [#76](https://github.com/cfornesa/augment-humankind-react-node/issues/76) collection/exhibit stage and media | #72/#73 | P1 / OPEN | Existing coverage for dedicated embed routes, Site-content leakage, and The Emerging media | Stage 2a frontend/runtime; implementation claims remain untrusted until QA. |
| 9 | [#66](https://github.com/cfornesa/augment-humankind-react-node/issues/66) shared public visual system/theme | truthful route surfaces | P1 / OPEN | Existing coverage for generic shell/footer, oversized navigation/cards, and blue links | Stage 2a frontend; keep visual work separate from #79 metadata. |
| 10 | [#77](https://github.com/cfornesa/augment-humankind-react-node/issues/77) public account/profile affordance | existing auth/session contract | P1 / OPEN | Existing coverage; authenticated behavior not re-audited in this public-only pass | Stage 2b complex/auth integration, then signed-out and signed-in browser QA. |
| 11 | [#56](https://github.com/cfornesa/augment-humankind-react-node/issues/56) → [#57](https://github.com/cfornesa/augment-humankind-react-node/issues/57) authoring and agentic editing | #57 depends on #56 | P1 / OPEN; #57 dependency-blocked | Existing coverage; no duplicate authenticated-authoring issue | Stage 2b complex business/data logic in strict sequence. |

Tracking parents [#65](https://github.com/cfornesa/augment-humankind-react-node/issues/65),
[#69](https://github.com/cfornesa/augment-humankind-react-node/issues/69),
[#70](https://github.com/cfornesa/augment-humankind-react-node/issues/70), and
[#71](https://github.com/cfornesa/augment-humankind-react-node/issues/71)
remain reconciliation containers, not implementation units.

### New criterion-ready definitions and evidence boundaries

- **#79:** `/api/pages` exposes complete Bio metadata, while final Chrome state
  on `/bio` retains generic title/description, omits all Open Graph tags, and
  correctly emits one canonical URL. Its issue body fixes the fixture, finite
  outcomes, files, focused/full commands, published verification boundary,
  out-of-scope work, and stage-2a routing. It is ready for PM validation.
- **#80:** the legacy Contact Form defines five ordered machine-value/label
  pairs, but production `GET /api/forms/1` returns `options: []` because the
  current parser accepts only string arrays. The issue also records that
  submissions presently check required presence but not configured select
  membership. It is intentionally blocked before engineering on explicit
  approval of a backward-compatible public option representation.
- **#81:** visible Chrome shows the required Inquiry type select with only a
  disabled placeholder. Its route-only contract depends on #80 and requires a
  truthful unavailable state if zero valid choices arrive. QA must use local
  doubles and must not transmit a real contact message.

### Duplicate, blocker, and already-covered report

| Finding | Class | Coverage decision | Owner / evidence boundary / exact next action |
|---|---|---|---|
| Bio stored metadata is not applied to the hydrated document head | implementation-defect | New #79; closed #24 remains immutable because its historical canonical/route closure is not this later metadata failure | PM/Stage 2a; verify `/bio` locally and on the custom-domain artifact after republish. |
| Required Contact inquiry select has no valid options | implementation-defect | Split into #80 data/API and #81 route UI because one issue would span stage 2b and 2a | Owner resolves #80's public-contract decision; #81 remains dependency-blocked. |
| Public option payload may need distinct `{value,label}` data | verification-boundary / decision gate | #80 created because the decision fronts distinct actionable repository work; no silent fallback to string labels | Owner approves the compatible shape; update `docs/api-compatibility-baseline.md` before engineering. |
| Real SMTP/contact delivery was not exercised | verification-boundary / non-actionable for this pass | No new issue: the audit deliberately avoids transmitting a real message, and #79-#81 do not claim mail delivery | Later QA uses deterministic mail doubles; production sending stays outside this distillation. |
| Authenticated account and authoring flows were not exercised | verification-boundary | No new issue: #77 and #56/#57 already own the exact work | Authenticated QA occurs only in those issue transactions. |
| Initial Blog-only loading shell, catalog/card density, generic footer/nav, piece action/order defects, and isolated-route Site-content leakage | implementation-defects | Already covered by #72/#74/#75/#76/#66; no duplicates created | Continue existing dependency order after #79 and any independent ready work. |
| Blog query filter returned only `My Thoughts on AI Ethics`; categories/feeds and representative post detail hydrated successfully | non-actionable / already working | Closed #58 evidence not contradicted; no issue | No next action. |

Existing durable topics already cover the new evidence:
`.agents/memory/content-and-data-integrity.md`,
`.agents/memory/accessibility-and-browser-evidence.md`,
`.agents/memory/migration-and-deployment.md`, and
`.agents/memory/published-artifact-sync.md`. No duplicate memory topic was
created.

Dependency rationale: #79 is the only independent newly discovered issue with
a complete closure contract. #80 is higher-severity but decision-blocked; #81
depends on #80. Existing issue ordering remains intact and no engineering
transaction starts from this distillation pass.

## Criterion-ready atomic handoff — current goal

The active goal is decomposed into these existing issues, in dependency order:

1. **#72 catalog/listing parity:** real CMS records, thumbnail-led bounded
   cards, canonical links, progressive/gallery navigation, truthful loading and
   empty/error states, responsive keyboard behavior.
2. **#73 detail presentation:** PHP ordering for return navigation,
   title/metadata, media surface, concise context, and long text; supported
   actions and comments remain functional.
3. **#74 ordinary piece runtime:** real inner scene/canvas readiness, compact
   in-stage controls, compact secondary Embed and functional Share below the
   stage, no redundant outer actions, final Versions section, and PHP footer.
4. **#75 isolated piece routes:** artwork-only immersive/embed surfaces,
   correct iframe-copy action, viewport-safe stage, and no leaked shell/Site
   content/footer/detail link.
5. **#76 collection/exhibit media:** preserve the preferred React slideshow,
   chooser, keyboard navigation, and ordered list while completing real media,
   thumbnails, captions, controls, and isolated routes.
6. **#66 shared visual system:** PHP visual tokens/layout/footer/navigation,
   admin-selected initial theme, and one lower-right light/dark icon only.
7. **#77 account surface:** rightmost desktop Account/profile affordance and
   session-aware profile photo/actions.
8. **#56 → #57 authoring:** complete authenticated generation/refinement,
   selected-version review, preview, accept/reject, recoverable failures, then
   plan-preview-approve targeted editing.

Each item has an existing GitHub issue, acceptance scope, and next action;
none is a newly discovered duplicate. #57 remains dependency-blocked by #56.

## Current published recheck after remote deployment commit — 2026-09-07

The current published React routes were reopened after `origin/main` advanced
to `c72326d`. That remote commit changes only the documentation/memory files;
it introduces no application implementation that would alter the findings.

The collection again starts with the fallback Blog-only/loading shell and then
hydrates four real items. The piece's AX tree now exposes an inner A-Frame
scene, image, and VR control, but the rendered screenshot still does not show
a usable artwork surface; the oversized Embed/Copy embed block remains the
dominant visible content. Read-only DOM measurement finds a nonzero outer
runtime iframe (`945×816`), but the sandboxed inner document is not available
to the parent inspection context and visual readiness is not established.
Therefore #74 acceptance must prove visible artwork rendering and in-stage
interaction, not merely iframe geometry, AX scene presence, or API success.

The same current tree still exposes `View piece details`, separate `EMBED`
and `Copy embed`, Versions before Current version context, and
`Download complete piece`; these remain the existing #74/#75 corrections.
No new issue is warranted.

## Fresh Chrome/PHP parity recheck — 2026-09-07

The published routes were opened again in the active Chrome session alongside
the locally launched PHP reference. This is discovery evidence only; no
application code was changed.

- `/collections/painful-growth-mistral-vibe` first exposes only the fallback
  Blog navigation and `Loading public content…`, then hydrates four real CMS
  items and the preferred React slideshow/chooser/list. After hydration, the
  collection screenshot shows oversized primary `Open immersive view`,
  `EMBED`, `Copy embed`, and `Share` buttons beneath the stage; the action
  hierarchy remains covered by the existing atomic criteria.
- `/pieces/123` hydrates metadata, but the published screenshot shows the
  expected artwork stage effectively absent in the viewport while the large
  `EMBED`/`Copy embed` block dominates the page. Its AX tree still exposes
  `View piece details`, both embed actions, Versions before Current version
  context, and `Download complete piece`. This is an implementation defect in
  #74, with isolated-route variants in #75.
- PHP `/portfolio/exhibits` and `/portfolio/exhibit-collections` expose
  search/filter controls, thumbnail-led archive cards, short supporting text,
  and complete attribution/footer navigation. React has real exhibit
  thumbnails and bounded excerpts, but omits the archive controls on those
  routes and still ends with the generic CMS footer. PHP The Emerging places
  the actual `emerging.codedart.org` artwork surface and metadata before long
  contextual text; React places the long description before an effectively
  empty carousel. These findings remain #72/#73/#76/#66.
- The live published shell currently exposes one lower-right light/dark icon;
  the reported visitor System/Light/Dark pills were not reproduced in this
  exact recheck. The requirement remains explicit: System is an admin-selected
  initial-mode setting, not a visitor control row, and #66 owns the shared
  visual/footer/navigation correction.
- Published `/admin/pieces/generate` exposes the admin navigation but reports
  that an administrator session is required. The PHP generation entry point
  likewise requires admin authentication. No authenticated browser proof of
  React create/generate/refine/selected-version review/preview/accept/reject
  and draft recovery exists in this pass, so the complete workflow remains
  open under #56, with #57 downstream.

No new issue is warranted. Every finding maps to #72, #73, #74, #75, #76,
#66, or #56/#57; the parent issues remain tracking-only.

## Loading-path diagnosis — 2026-09-07

Source tracing identifies why real CMS content can appear absent for a long
initial interval. `apps/web/src/main.tsx` gates the first usable render behind
one large `Promise.all`: portfolio/detail routes request site, navigation,
pages, posts, categories, every piece, every platform collection, every
native collection, every exhibit, the selected record/render, and optional
comments before setting `loading` false. The published endpoints for the
painful-growth collection and piece 123 currently return 200, so the observed
empty/loading experience is not evidence of missing CMS data.

The actionable requirement is progressive route-aware hydration: render a
truthful loading shell/skeleton, resolve the primary catalog/detail payload
without waiting for unrelated datasets, isolate optional resources, and show a
bounded retry/error state for the resource that actually failed. #72 owns
catalog/listing loading; #74 owns piece/detail runtime loading. No new issue
is warranted.

## Legacy capability crosswalk update — 2026-09-07

The read-only `legacy/public/app/router.php` comparison confirms that the
requested “everything available in PHP” boundary includes, at minimum, the
public portfolio indexes/detail routes, platform collections, piece and
collection downloads, embed and immersive routes, comments, feeds, auth,
media delivery, and the authenticated artwork workflow. The React dispatcher
contains corresponding public/admin route predicates and the Node API exposes
the corresponding read/write aliases, so no absent route family was discovered
that warrants a new issue.

The PHP authoring routes are specifically `/admin/pieces/generate`, its
preview/regenerate/save actions, `/admin/pieces/refine-ai`, piece create/edit,
thumbnail/status/delete, and version create/edit/delete/set-current/fork.
These map to #56's complete authoring acceptance matrix; source endpoints are
not proof of authenticated browser parity. The next #56 QA boundary must
exercise the selected version, profile/persona, preview, accept/reject,
recoverable draft, and version-history flow through the browser.

Parent issues #65, #69, #70, and #71 remain tracking-only and do not receive
duplicate child work. Any future route/capability finding must first be
classified against #72–#77 or #56/#57 through the discovery gate.

## Exact published URL recheck — 2026-09-07

Opening the exact user URLs without query parameters reproduces the loading
shell on both routes. The collection subsequently hydrates four real CMS
items with the preferred React slideshow/chooser/list. The piece subsequently
hydrates metadata and outer controls, but its artwork iframe contains no inner
scene or canvas in the accessibility tree. This is confirmed #74 runtime
failure evidence, not merely a cache or audit-query discrepancy.

The remaining acceptance boundary is unchanged: repair the runtime so the
stage is visibly usable, keep compact PHP-equivalent controls in the stage,
retain compact Embed and Share below it, remove only redundant outer actions,
and place Versions after every other piece-content section. No duplicate issue
is warranted.

Credential-free HTTP diagnostics show the render API returns A-Frame HTML,
generated code, two media records, and version 3; the published runtime
bundles also return JavaScript 200 responses. The browser iframe nevertheless
has no inner scene/canvas. This makes iframe DOM/canvas readiness and runtime
error capture mandatory #74 QA evidence; API and asset status alone are
insufficient.

The source narrows the likely product defect: `RuntimePieceFrame` treats the
iframe's generic `onLoad` as ready, while the runtime-started message occurs
before A-Frame necessarily creates its canvas. The UI can thus show a blank
stage without a truthful failure state. Engineer acceptance must wait for
inner scene/canvas readiness, enforce a bounded startup timeout, and expose a
visible diagnostic/fallback when rendering never starts.

## Current live PHP/React audit — 2026-09-07

Fresh Chrome sessions compared the published React collection, piece, exhibit,
and exhibit-collection routes with the locally launched PHP application. React
initially presents a loading shell with only Blog in the navigation; after
hydration, the collection exposes four real CMS pieces and the piece exposes a
live A-Frame stage. Treat the user's empty/glitching report as an observable
loading/runtime state requiring truthful recovery and runtime console QA, not
as proof that the dataset is absent. Reuse #72 and #74.

The PHP piece surface is heading/description, stage with compact controls,
one Embed disclosure, prompt/context, Versions, then the full footer. React's
published AX tree still contains a self-linking View piece details action,
EMBED plus Copy embed, Versions before current-version context, a duplicate
download action, and only a generic CMS footer. #74/#66 must retain compact
Embed and functional Share below the stage, remove only redundant duplicate
actions, put Versions after every other piece-content section, and restore
footer content/navigation.

The PHP The Emerging detail surface places return navigation, title/year, and
the actual embedded artwork before its context and long description. React
places the full description before the carousel and its embedded surface is
currently effectively empty in the accessibility tree. This is already
#73/#76. React exhibit listings do have thumbnail nodes and bounded excerpts,
but exhibit-collection listings omit a thumbnail for one populated record;
compare all populated/empty/error card states against PHP under #72.

The current published artifact exposes only the lower-right light/dark icon
after hydration; System/Light/Dark visitor pills were not reproduced in this
audit. Initial shell hydration, footer, account/profile affordances, and
admin-selected System semantics remain #66/#77. Authenticated generation,
refinement, selected-version review, preview, acceptance/rejection, and
recoverable failures remain #56/#57 and have no authenticated browser proof.

No new issue is warranted; every finding maps to the existing atomic manifest
#72/#73/#74/#75/#76/#66/#77/#56/#57.

## Post-publish verification — c63ffc0 — 2026-09-07

After the user's republish confirmation, the credential-free published smoke
check passed for the origin, health, database health, site, navigation, and
pages probes. Fresh Chrome inspection of the published collection and piece
routes confirms that c63ffc0 is live. The collection has four CMS-backed
items, thumbnails, slideshow/chooser/list content, and the compact theme
control. The piece route still exposes the known outer action/order gap and
therefore remains open under #74/#75.

This live evidence does not change the corrected requirement below: keep
compact Embed and Share below the stage, remove only redundant duplicate
actions, and put versions after the other piece content as the final content
section before the closing page boundary/footer. No new issue is warranted.

## Latest user correction — piece action and version ordering — 2026-09-07

The latest clarification supersedes any accidental implementation drift: the
piece action row belongs under the stage and remains visually secondary. Keep
the functional Share action alongside the single Embed/copy-embed action; do
not make either action a prominent panel or move it above the stage. The
Versions section belongs under all other piece content as the final piece
content immediately before the surrounding page/footer boundary—not above the
description, stage, or supporting context. This is a refinement of existing
#74/#75 acceptance criteria, not permission to broaden the current #72 catalog
implementation.

## Fresh browser distillation — PHP ordering and published boundary — 2026-09-07

The local PHP `/pieces/123` browser tree is the authoritative composition
reference: title and description, artwork stage with compact in-stage controls,
one Embed action below the stage, Prompt/context, Versions, then the footer.
The published React `/pieces/123` tree still contains a self-linking `View
piece details` action, separate `EMBED` and `Copy embed` actions, no Share
action, a duplicate download action/current-version line, and a different
Prompt/context/Versions composition. This remains covered by #73/#74/#75/#66;
no duplicate issue is warranted.

The current published React `/collections/painful-growth-mistral-vibe` does
hydrate four real items and preserves the slideshow/chooser, but its surface
still differs from PHP in shell/footer/action styling. The published React
`/portfolio/exhibits` shows thumbnails and bounded excerpts, while the current
published artifact does not show the newly pushed archive filter controls.
Because `944437e` has not been explicitly confirmed as synced and republished,
this is deployment-boundary evidence, not QA evidence for that revision.

The current piece-surface distillation is corrected as follows: keep Embed and
Share under the stage as compact, visually subordinate actions. Embed copies
the iframe code, while Share must use Web Share when available and a copy
fallback otherwise. Do not promote either action into the stage toolbar or
remove either one. Remove only the redundant outer actions already identified
by the user: Open immersive view, separate Copy embed, Download complete piece,
and the self-linking View piece details action.

Place versions after all other piece content as the final content section
before the closing page boundary/footer. They must not appear above the
heading, description, stage, or supporting piece content. This is a direct
correction to the existing #74/#75 acceptance wording; it is not a new issue.

### Final prominence/order clarification — 2026-09-07

The owner further clarified the visual hierarchy after reviewing the current
implementation: Embed and Share must remain compact, visually subordinate
actions underneath the stage. Neither belongs in the stage toolbar or as a
prominent primary button. Share must remain present and functional through Web
Share with a copy-link fallback. Embed is the single copy-iframe-code action;
there must be no separate `Copy embed` action.

Versions are the final piece-content section, after the stage and every other
piece-content/action section, immediately before the closing footer/page
boundary. This explicit ordering is part of #74/#75 acceptance and is not a
new issue.

## Current Chrome reconciliation — 2026-09-07

The currently published React artifact was inspected again in Chrome. The
collection route hydrates four real CMS pieces and preserves the preferred
slideshow, chooser, and ordered list, so the earlier empty-data symptom is
not reproduced in this audit. The piece route still contains redundant outer
actions (`View piece details`, `Open immersive view`, separate `EMBED`, `Copy
embed`, `Share`, and `Download complete piece`) alongside the stage, and its
stage actions remain text-labelled rather than matching the PHP compact icon
affordances. These are still implementation defects under the existing
#74/#75/#66 issues. The published artifact is only a baseline observation;
it does not verify the unpublished `45e71d8` revision.

The live issue list was rechecked: #66, #72, #73, #74, #75, #76, #77, #56,
and #57 remain open. No duplicate issue is needed, and no application code or
tests were changed during this reconciliation.

The read-only legacy source comparison further narrows the runtime handoff:
`legacy/public/app/helpers/immersive-chrome.php` is the source of the compact
icon toolbar, download menu, sound/piece-controls panel, microphone/camera
controls, hand guide, VR affordance, and fullscreen affordance. The React
runtime work should reproduce that interaction contract with React-owned
components and accessible labels; it should not copy PHP markup or modify
`legacy/`.

The current React source also has a direct composition smell for the next
engineer pass: `PublicPortfolio` returns early for `pieceRoute`, then retains
an unreachable second `pieceRoute` branch. `RuntimePieceView` and
`RuntimeCollectionView` still emit detail links from runtime surfaces,
including isolated contexts. These findings belong to #74/#75 and require no
new issue.

## User-directed full-parity reconciliation — 2026-09-07

The owner clarified that the React rewrite should be adapted to explicit user
preferences rather than copied literally. The authoritative atomic mapping is
recorded in `_docs/tasks.md`; criterion-ready GitHub comments were added to
#56, #66, #72, #73, #74, #75, and #76. No duplicate issue was created.

- Preserve the React slideshow, thumbnail chooser, keyboard navigation, and
  ordered list where the owner prefers them.
- Keep the single lower-right light/dark icon; System remains admin-selected
  initial mode only.
- Use thumbnails and bounded supporting text for portfolio, exhibit,
  exhibit-collection, and intentional site-content cards.
- Keep piece stages first and put artwork controls inside the stage; ordinary
  piece pages get one copyable Embed action and a functional Share fallback,
  without redundant immersive/copy/download/detail actions.
- Make immersive/embed piece routes artwork-only and remove Site content,
  footer, shell, and redundant detail links from those surfaces.
- Retain full authenticated generation/refinement/version-review scope under
  #56.

Discovery evidence: Chrome AX trees from the published React collection,
piece, embed, and immersive routes plus the locally launched PHP portfolio,
collection, piece, exhibit-list, exhibit-collection-list, and The Emerging
routes. This is a discovery pass only; no application code or tests were
changed.

## Latest reconciliation — 2026-09-07

### Fresh republished Chrome/PHP discrepancy update

After the user confirmed that `508d51c` was republished, Chrome comparison of
the published React app with the launched PHP reference found two additional
criterion-level gaps. The React public shell currently ends with the generic
CMS-database footer message and does not expose the PHP footer attribution and
footer navigation; this is shared shell treatment covered by #66, not a new
issue. On `/pieces/123`, React's in-stage actions are text-labelled
(`Screenshot`, `Immersive / VR`, `Download`, `Fullscreen`, and `Interaction
guide`) while PHP uses compact icon controls with accessible labels and the
same actions. This is route-specific functional/stylistic overlay parity
covered by #65, not a new issue.

The live artifact otherwise now hydrates the painful-growth collection with
four real pieces and renders a live Beating HeART stage; the earlier data-empty
and runtime-glitch symptoms are not reproduced in this audit. The remaining
visual differences are still actionable under the existing #65/#66 scopes.

The same AX comparison also shows a duplicated piece heading: React presents
the title in the detail wrapper and repeats the heading inside the runtime
surface. The detail description is present once but is positioned incorrectly
relative to the title/stage. The PHP-equivalent composition keeps one larger
outer heading, places the description in the correct position, and removes the
runtime's repeated heading. This is part of #65's piece composition/order
acceptance, not a new issue.

Issue #74 is now CLOSED after the user-confirmed republish of `90631a5` and
fresh Chrome QA. The published piece route produces a live A-Frame canvas with
no console errors at desktop and 320/375/390px widths; the AX tree confirms
stage-first ordering and accessible in-stage controls. The older runtime-failure
observations below are retained as historical discovery evidence.

The next selected atomic unit is #76. Its engineer change adds a PHP-like
collection/exhibit stage with ordered thumbnail navigation, keyboard controls,
media fallback states, and collection immersive/embed actions while retaining
the ordered detail cards. Source checks pass; deployment and live visual QA
remain required before #76 can close.

### Post-republish correction

The published collection slideshow is now confirmed as a valuable React
improvement and must be retained alongside the ordered list. However, its
`/immersive/collections/*` route still keeps the public shell and renders the
portfolio surface beneath the isolated collection view, while a dedicated
`/embed/collections/*` route is absent and the collection embed action points
to the immersive route. These are #76 implementation defects. Separately,
published portfolio card links compute as browser-default blue/underlined/bold
while PHP artwork links use ivory, non-underlined Lora; this is already covered
by #66's visual-system scope. The current published piece A-Frame canvas is
healthy, so the earlier glitch is historical for `0d0fdba`.

### The Emerging correction

The published React `/portfolio/exhibit/the-emerging` surface also diverges in
two distinct ways: its full contextual description appears before the media
surface, whereas PHP orders return navigation, title/year, and artwork before
the longer details (#73); and its media carousel exposes only title/caption and
navigation while PHP visibly loads the `emerging.codedart.org` embedded artwork
inside the stage (#76). These are separate acceptance items, not a new issue.

### Public account-surface discovery

The React header source currently renders only the brand, CMS navigation, and
`ThemeControl`; no Account/profile control or authenticated session/profile
fetch is present. PHP provides a rightmost public Account control and replaces
the profile icon with the signed-in user's photo. This is a distinct
session-aware public-shell capability, so the discovery gate created existing
GitHub issue [#77](https://github.com/cfornesa/augment-humankind-react-node/issues/77),
linked it to #65/#66, and kept it out of #76. Backend auth/session support is
already covered by closed #9.

## Republished Chrome/PHP recheck — 2026-09-07

The user-confirmed republish was inspected in Chrome and compared directly
with `http://127.0.0.1:8080/pieces/123`:

- React collection hydration is now confirmed: the painful-growth collection
  renders four real CMS pieces. Its remaining #65 gap is composition and
  density: the global hero appears above the detail, while PHP presents the
  portfolio/gallery as compact thumbnail cards with bounded supporting text.
- React `/pieces/123` now places the runtime before versions/context and exposes
  in-stage Screenshot, Immersive/VR, sound, Download, Fullscreen, and
  Interaction guide controls. PHP additionally presents a distinct in-stage
  icon toolbar, a visible `EMBED` action, a Prompt section, and the immersive
  link in the metadata area; these are acceptance details for #65, not optional
  polish.
- The live React stage still fails with `PIECE_ENGINE is not defined` plus an
  A-Frame eval-policy error. Root cause is the fragile cross-script render
  contract. Commit `0aa4ff0` passes engine/code/id through `window` and the
  shared runtime reads that explicit contract; deploy and browser-verify it
  before treating the runtime criterion as complete.
- PHP’s current piece route has the expected icon-only lower-right theme
  toggle. The React live route also exposes only the icon, so the previously
  reported System/Light/Dark-pill symptom is not present in this artifact;
  configured default semantics and visual styling remain #66.

No new issue was created: runtime, embeds, gallery composition, thumbnails,
and action ordering remain covered by #65; shell/theme parity remains #66;
authenticated generation/refinement/review remains #56/#57. Next ordered
action is deploy `0aa4ff0`, re-run the piece/embed probes, then PM/engineer
the complete #65 gallery/detail matrix before advancing to #66.

### Surface-control invariant

The user clarified that PHP-style functional overlays are the end-state for
all public art surfaces, not just individual pieces. The #65 matrix must
therefore verify the appropriate in-surface controls, gallery navigation,
thumbnail/media actions, immersive links, fullscreen/sound/download behavior,
and embed behavior for pieces, piece collections, exhibit collections,
exhibits, immersive routes, and embeddable routes. A generic page-level action
row is not sufficient evidence of parity.

## Atomicity reconciliation — 2026-09-07

The former broad #65 scope was decomposed through the discovery gate into
independently implementable and verifiable children:

| Issue | Atomic scope | Dependency/order |
|---|---|---|
| [#69](https://github.com/cfornesa/augment-humankind-react-node/issues/69) | Portfolio/gallery/catalog surfaces, thumbnails, excerpts, navigation, and states | P0; first public-surface unit |
| [#70](https://github.com/cfornesa/augment-humankind-react-node/issues/70) | Individual piece runtime, functional stage overlays, immersive/VR, and piece embed | P0; parallel with #69 |
| [#71](https://github.com/cfornesa/augment-humankind-react-node/issues/71) | Collection/exhibit/immersive surface-specific controls and media navigation | P1; after #69/#70 conventions |

#65 is now a tracking parent only. #66 remains the separate visual-system and
theme issue; #56 remains contextual generation/refinement/version review; #57
remains dependency-blocked by #56. No duplicate issue was created for those
existing scopes. Each atomic child must pass its own PM → engineer → QA →
reconciliation gates before the parent or downstream issue advances.

## Atomicity re-groom — current user-reported re-audit, 2026-09-07

The fresh Chrome comparison exposed that #69, #70, and #71 still bundled
independently implementable surfaces. They are now tracking parents with
criterion-ready children:

| Parent | Atomic child | Scope |
|---|---|---|
| #69 | [#72](https://github.com/cfornesa/augment-humankind-react-node/issues/72) | Portfolio/catalog listing surfaces and states |
| #69 | [#73](https://github.com/cfornesa/augment-humankind-react-node/issues/73) | Collection/exhibit non-runtime detail presentation |
| #70 | [#74](https://github.com/cfornesa/augment-humankind-react-node/issues/74) | Individual piece runtime bootstrap, stage, and controls |
| #70 | [#75](https://github.com/cfornesa/augment-humankind-react-node/issues/75) | Individual piece immersive/embed routes and iframe copy |
| #71 | [#76](https://github.com/cfornesa/augment-humankind-react-node/issues/76) | Collection/exhibit stage, media, immersive, and embed surfaces |

Fresh evidence: PHP `/collections/painful-growth-mistral-vibe` is stage-first
with a framed canvas, immersive link, EMBED control, and ordered piece media;
the live React route has four real CMS cards and generic collection actions but
does not render that collection stage. PHP `/pieces/123` renders a live A-Frame
canvas; the live React route currently reports `EvalError` because the served
srcdoc CSP lacks `unsafe-eval`, despite the current source containing the fix.
The visitor theme control symptom is one lower-right icon in the current live
artifact; System/Light/Dark visitor pills remain prohibited and are owned by
#66's existing visual-system scope.

No duplicate issue remains: #72–#76 are linked to their existing tracking
parents, and #66/#56/#57 retain their existing scopes. The next implementation
unit is selected through the parent/child PM gate; no code was changed during
this distillation pass.

## Current audit continuation — live Chrome parity audit, 2026-09-07

The current cache-busted Chrome session and launched PHP reference produce this
reconciled evidence:

| Surface | Current evidence | Classification / issue |
|---|---|---|
| Published platform collection | Four real CMS pieces, thumbnails, titles, links, and actions are present; the user-reported data absence is not reproduced in this audit | Data absence is non-actionable at this boundary; presentation remains #65/#66 work |
| Published piece detail | Global hero and metadata/version/context precede the stage; old controls are outside it; A-Frame stage is black/glitching | implementation-defect / #65 |
| Published piece embed | Retains React shell/hero and black stage; PHP embed is viewport-filling artwork with in-stage controls | implementation-defect / #65 |
| PHP portfolio vs React portfolio | PHP uses compact thumbnail/excerpt cards; React has oversized hero/generic spacing and overly long exhibit/collection text | implementation-defect / #65 + #66 |
| Theme controls | Current live AX has only the lower-right icon; visitor System/Light/Dark pills are not reproduced | Specific pill symptom non-actionable for current artifact; PHP theme semantics remain #66 |
| Authoring | PHP generation/refinement/version review remains a separate complete workflow requirement | implementation-defect / #56; #57 dependency-blocked |

The published artifact still identifies `index-DdJLUPKy.js` and runtime markers
from `226b1ab`; source commits `bf55d12` and `3827493` are not live. No new
issue or Docker service is warranted. The next handoff is PM grooming for #65
with a route/action matrix, then #66 visual-system grooming, followed by the
existing #56 → #57 dependency order.

## Current audit continuation — PHP piece-surface parity scope, 2026-09-07

The PHP comparison now makes the following #65 acceptance criteria explicit:
the public piece detail is stage-first; controls are positioned inside the
stage; immersive/VR navigation is visible from the piece; the EMBED action
copies a usable iframe snippet for external pages; and prompt, AI context,
sound feel, version history, download, and comments follow the stage in the
reference order. The existing `SurfaceActions` implementation already builds
an iframe snippet, but its placement and the public detail ordering still need
live verification. This is an expansion of #65, not a duplicate issue.

Source work in `71409ee` moves runtime controls into the stage surface and adds
an explicit immersive/VR action. The next engineer/QA pass must reorder the
piece detail around the stage, verify the embed route in a fresh external
page, and compare the full control matrix with PHP. No republish is requested
in this pass; deployment remains a later manual boundary after source QA.

## Current audit continuation — PHP visual-system parity scope, 2026-09-07

The user explicitly requires close visual parity with the refined PHP
application, not only functional route parity. Reconcile this as acceptance
criteria across the existing issues:

| Surface | Existing issue | Required parity evidence |
|---|---|---|
| Global shell | #66 | Celestial background/runtime, logo, script/serif typography, header/navigation framing, spacing, palette, responsive behavior, and one icon theme control |
| Portfolio/gallery | #65 and #66 | Compact thumbnail cards, borders/shadows, titles/metadata, ordered sections, progressive loading, and mobile wrapping |
| Piece detail | #65 | Stage-first composition, in-stage controls, immersive/VR link, usable copied iframe embed code, prompt/context/version order, downloads/comments |
| Runtime routes | #65 | `/immersive/*` and `/embed/*` render the artwork in external-page-safe isolation and retain the PHP action semantics |

No new issue is needed. The next PM/engineer/QA pass must compare the launched
PHP app and published React app at desktop and mobile sizes, preserve the
opaque runtime sandbox and accessibility semantics, and record screenshots/AX
trees plus interaction evidence. Implementation is paused at this scope gate;
the already committed runtime-control experiment is not yet considered QA
complete.

## Current audit continuation — live runtime recheck, 2026-09-07

Cache-busted Chrome verification now shows the retained collection cards,
celestial PHP-style shell, primary navigation, and the single lower-right
visitor theme icon on the published React routes. The PHP piece still renders
live A-Frame content, while React `/pieces/123` retains the isolated scene
without a canvas. This remains an implementation defect in #65, not a missing
CMS payload: `/api/art-pieces/123/render` and the PHP route both return/render
the retained piece.

Commit `26aa45d` defers the generated A-Frame scene bootstrap until the task
after the A-Frame bundle loads, so large generated scenes do not race the
scene lifecycle. Typecheck, build, and the full test suite pass. Manual
verification boundary: sync and republish `26aa45d`, then rerun desktop/mobile
Chrome against PHP and the complete #65 acceptance matrix. The order remains
#65 → #66 → #56 → #57; no new issue or Docker service is warranted.

## Current audit continuation — fresh Chrome/PHP re-audit, 2026-09-07

### #65 mobile runtime follow-up

Post-republish desktop checks passed, but a fresh mobile reload showed the
opaque React artwork iframe retaining `<a-scene>` markup without an A-Frame
canvas. The published runtime bundle is served with Helmet's default
`Cross-Origin-Resource-Policy: same-origin`, which blocks a subresource loaded
from an opaque `sandbox="allow-scripts"` srcdoc frame. This remains #65. The
source fix sets `Cross-Origin-Resource-Policy: cross-origin` only on
`/piece-runtime/*`; it does not add `allow-same-origin` or otherwise weaken the
iframe sandbox. It requires commit/push, manual republish, and fresh desktop
and mobile verification.

The header fix reached production but the valid A-Frame piece still falls
back. Commit `e5802f9` now relays only a bounded first line of the isolated
runtime error into the visible fallback, allowing the next deployed check to
identify the remaining bootstrap defect without exposing generated source or
weakening the sandbox. Replit sync/republish is the current verification
boundary.

The active Chrome session was used to inspect both the published React app and
the launched PHP reference. This is a reconciliation pass, not proof of
completion:

| Finding | Classification | Existing issue | Evidence / next action |
|---|---|---|---|
| React piece runtime is intrinsically sized at the upper-left instead of filling the stage | implementation-defect | #65 | Live screenshot versus PHP `/pieces/123`; commit `895fde9` adds the missing artwork-runtime `unsafe-eval` CSP allowance after `839652e` sizing alone did not initialize A-Frame; republish and rerun desktop/mobile QA |
| Collection route contains four real CMS cards, but gallery/card parity must be audited across all portfolio/exhibit surfaces | implementation-defect / covered | #65 | Live AX tree and screenshot contain four items; PHP `/portfolio` shows compact thumbnail/text cards and progressive loading; compare all route families |
| React shell must preserve PHP celestial runtime and one lower-right icon toggle; visitor System/Light/Dark is not allowed | implementation-defect | #66 | PHP screenshot/AX tree has one `Toggle dark mode`; live React has one icon toggle; continue configured runtime/token parity without adding pills |
| PHP piece generation/refinement/version review remains unverified end-to-end in React | implementation-defect / covered | #56 | Existing issue and authenticated boundary; PM-groom complete generation/review workflow before implementation |
| Agentic piece creation/layer editing depends on generation/review parity | dependency-blocked | #57 | Existing issue; no new issue; start only after #56 |

### Reconciled manifest

1. **#65** — open/reopened, P0, no dependency. Owns public routes,
   thumbnails/cards, gallery/immersive navigation, and isolated piece runtime.
   Next: PM/engineer pass for stage sizing and compact gallery parity, then
   commit/push, republish, and desktop/mobile QA.
2. **#66** — open, P1, queued behind #65. Owns admin-configured initial mode,
   PHP celestial visual runtime, typography/logo/navigation/framing, and the
   single visitor light/dark icon control.
3. **#56** — open, P1, queued behind the public parity gates. Owns the complete
   authenticated PHP generation/refinement/version-review loop.
4. **#57** — open, dependency-blocked by #56. Owns plan-preview-approve and
   targeted layer editing after #56 is verified.

No new GitHub issue or memory topic is warranted: each actionable gap is
already covered by an existing issue, and no applicable Docker Compose service
was found.

## Current audit continuation — fresh user-reported parity re-audit, 2026-09-07

The user-reported failure remains materially valid at the visual layer. Fresh
Chrome confirms real retained CMS data on the published collection and piece
routes, but the React shell is generic black/editorial styling rather than the
PHP reference's configured celestial runtime. The PHP collection visibly
provides a star/nebula field, script-style collection title, configured
logo/navigation arrangement, blue framed gallery, and icon theme control;
React currently lacks those visual/runtime effects. The collection reached
four real CMS cards within the observed 2.5-second audit window, so missing
database content is not the primary current defect.

The published React shell exposes only the lower-right light/dark icon toggle;
System/Light/Dark pills were not present in this audit. System therefore stays
an admin-chosen initial mode, not a visitor-facing third option. No duplicate
issue is needed. The isolated piece stage is a separate reopened #65 finding:
the valid runtime renders at intrinsic width in the upper-left instead of
filling the responsive PHP stage. #65 therefore precedes #66 in the manifest.

### Reconciled ordered manifest

| Order | Issue | Classification / status | Dependencies | Criterion-ready next action |
|---:|---|---|---|---|
| 1 | [#65](https://github.com/cfornesa/augment-humankind-react-node/issues/65) | implementation-defect / OPEN / reopened | none | Finish responsive isolated-stage sizing; deploy and verify the rendered A-Frame stage against PHP at desktop/mobile sizes. |
| 2 | [#66](https://github.com/cfornesa/augment-humankind-react-node/issues/66) | implementation-defect / OPEN / queued | #65 | Apply the configured PHP visual runtime and tokens across public pages; preserve the single icon toggle and admin-selected default; verify PHP desktop/mobile and reduced-motion behavior. |
| 3 | [#56](https://github.com/cfornesa/augment-humankind-react-node/issues/56) | implementation-defect / OPEN | #66, #67 | PM-groom and browser-verify authenticated PHP generation, refinement, version selection, preview, and recoverable review. |
| 4 | [#57](https://github.com/cfornesa/augment-humankind-react-node/issues/57) | dependency-blocked / OPEN | #56 | Start only after #56 passes; then groom plan-preview-approve and targeted layer editing. |

### Duplicate, blocker, and boundary report

- The visual mismatch is already covered by #66; no new issue was created.
- Public route/content and isolated runtime work is owned by reopened #65; the
  current evidence proves the runtime starts but contradicts responsive stage
  sizing parity.
- Generation/refinement and agentic authoring remain owned by #56/#57 and are
  not being omitted.
- The worktree contains an uncommitted #66 runtime-theme implementation;
  GitHub `main` and the published artifact have not consumed it. Commit/push
  and Replit sync/republish are explicit deployment gates.
- Docker Desktop is running, but neither repo exposes an applicable Compose
  service for this pass; no container issue was found.

## Current audit continuation — #65 closed after post-republish QA, 2026-09-07

The user-confirmed republish consumed the runtime changes. Fresh Chrome and
direct HTTP verification now show the public collection, piece, immersive,
embed, and portfolio routes hydrated with retained CMS content. The isolated
piece runtime renders artwork; `/piece-runtime/piece-runtime.js` returns
JavaScript (`text/javascript`, 158399 bytes), and the piece stage exposes the
PHP-equivalent control/context contract. Portfolio progressive loading and the
icon-only visitor theme toggle were also exercised. GitHub #65 received a
criterion-level `QA: PASS` and is closed; the remote closed state was verified.

This resolves the public route/gallery/runtime issue, not the entire parity
goal. The ordered manifest remains #66 (configured visual system/theme), #56
(generation/refinement/version review), and #57 (plan-preview-approve editing).
The next task must begin with PM grooming for #66; no duplicate or Docker issue
is warranted.

## Current audit continuation — fresh live Chrome failure investigation, 2026-09-07

Fresh Chrome inspection of the published custom domain and the local PHP
reference refines, rather than narrows, the open parity work. The collection
API returns the real four-item CMS collection and the live DOM eventually
contains four image-backed cards (piece IDs 48–51), but the first several
seconds present only `Loading public content…`, and the visual treatment is
still a generic black/editorial shell rather than the PHP portfolio surface.
The collection comments endpoint returns 404 because comments are disabled;
the current source has the optional-resource boundary fix, but the deployed
artifact must be verified against the current revision.

The live `/pieces/123` API and render API both return real data. Chrome shows
the detail metadata and an iframe, but the iframe is a white/broken surface.
The render payload is an A-Frame scene with a GLB and image assets and
generated code that expects AFRAME/THREE; the current isolated document does
not provide the PHP stage runtime/library bootstrap. The PHP reference also
has screenshot, download variants, immersive/VR, sound, controls, hand-guide,
fullscreen, prompt/profile/persona/sound context, and version presentation,
which remain absent or incomplete in React.

### Fresh ordered manifest

| Order | Issue | Classification / status | Dependencies | Exact next action |
|---:|---|---|---|---|
| 1 | [#65](https://github.com/cfornesa/augment-humankind-react-node/issues/65) | implementation-defect plus deployment verification boundary / OPEN / REOPENED / P0 | none | PM: groom the complete public detail contract: optional-resource loading, real collection hydration, bounded gallery cards, working isolated A-Frame/runtime bootstrap, PHP piece-stage controls/metadata, and populated/empty/error browser evidence. |
| 2 | [#66](https://github.com/cfornesa/augment-humankind-react-node/issues/66) | implementation-defect / OPEN / REOPENED / P1 | #65 | PM: groom the admin-configured celestial visual runtime, PHP-derived layout/background, and single lower-right visitor icon toggle; do not restore public System/Light/Dark pills. |
| 3 | [#56](https://github.com/cfornesa/augment-humankind-react-node/issues/56) | implementation-defect / OPEN / REOPENED / P1 | #65, #67 | PM: groom and browser-verify the complete authenticated PHP generation/refinement/version-review workflow. |
| 4 | [#57](https://github.com/cfornesa/augment-humankind-react-node/issues/57) | dependency-blocked / OPEN / REOPENED / P1 | #56 | Remains downstream until #56’s generation/review boundary is verified. |

### Fresh duplicate and blocker report

- No new issue is needed. The broken piece runtime, detail loading, collection
  hydration/gallery contract, and piece-stage parity are all within #65;
  configured visual/runtime-theme work is #66; generation/review is #56 and
  #57.
- The live comments 404 is an implementation boundary only when it can reject
  primary content; the current source fix must be proven in the deployed
  artifact. It is not a schema or production-data problem.
- The blank iframe is an implementation defect, not a harmless browser
  limitation: the published render payload is present, but the isolated
  runtime has no usable A-Frame/THREE bootstrap and no explicit failure state
  for this case.
- The source commit `919176e` remains local-only (`main` is one commit ahead
  of `origin/main`), so live verification of its prompt metadata and excerpt
  fixes is still a deployment boundary. Manual Replit sync/publish must not be
  silently inferred from local tests.

## Current audit continuation — Chrome/PHP comparison after user-initiated republish, 2026-09-07

Fresh Chrome and the launched PHP reference were compared again after the
user-initiated republish. The published React routes now return retained CMS
content: `/collections/painful-growth-mistral-vibe` shows four image-backed
piece cards, `/pieces/123` shows Beating HeART, an interactive iframe, and
three versions, and the public shell shows configured navigation plus only the
lower-right icon theme control. This supersedes the earlier “global content
load failure” observation for those two routes.

The comparison also found remaining parity defects. PHP `/portfolio/exhibits`
uses thumbnail cards with bounded excerpts, while React renders the complete
exhibit descriptions. PHP `/pieces/123` exposes the current prompt, AI
profile/persona, sound context, download variants, screenshot, sound, hand
guide, fullscreen and immersive controls; React exposes only a generic
immersive/embed/share row, versions, preview, and one download link. PHP also
renders the configured `celestial` layout theme (`data-layout-theme`, runtime
CSS, and `#celestial-background`), while React receives `themeRuntime` from
`/api/site` but does not apply the configured visual system. The source-level
immersive exhibit implementation is present at `626be3f`, but the custom
domain still redirects `/immersive/exhibits/{slug}` to the collection surface,
so the published artifact has not yet been proven to contain that revision.

### Ordered issue manifest

| Order | Issue | Classification / status | Dependencies | Exact next action |
|---:|---|---|---|---|
| 1 | [#65](https://github.com/cfornesa/augment-humankind-react-node/issues/65) | implementation-defect plus deployment verification boundary / OPEN / REOPENED / P0 | none | PM: groom bounded exhibit excerpts, PHP piece-stage controls/metadata, gallery routes, and live artifact verification as one public interaction contract. |
| 2 | [#66](https://github.com/cfornesa/augment-humankind-react-node/issues/66) | implementation-defect / OPEN / REOPENED / P1 | #65 | PM: groom configured runtime-theme application, celestial visual tokens/background, and one admin-gated default plus visitor icon toggle. |
| 3 | [#56](https://github.com/cfornesa/augment-humankind-react-node/issues/56) | implementation-defect / OPEN / REOPENED / P1 | #65, #67 | PM: groom the complete PHP generation/refinement/version-review workflow and prove it with an isolated authenticated browser fixture. |
| 4 | [#57](https://github.com/cfornesa/augment-humankind-react-node/issues/57) | dependency-blocked / OPEN / REOPENED / P1 | #56 | Remains downstream; do not claim plan-preview-approve parity until #56’s context/version boundary is browser-verified. |

### Duplicate, blocker, and boundary report

- No new issue is needed: public excerpts, piece-stage parity, gallery
  navigation, immersive routes, and visual parity are already owned by #65 and
  #66; generation and agentic authoring remain owned by #56 and #57.
- The published-domain immersive-exhibit mismatch is a verification boundary
  only for the newest source revision after the user’s republish. It becomes a
  workflow/deployment follow-up only if Replit’s Git/deployment state cannot
  consume the clean remote `main` revision after a manual sync/publish.
- The PHP server is running at `127.0.0.1:8080`. Docker Desktop is running but
  neither the PHP repo nor the rewrite exposes an applicable Compose runtime.
  PHP and published data were inspected read-only; no shared-data mutation or
  authenticated fixture was attempted.

### Durable memory

The repeated distinction between GitHub `main`, Replit’s fetched workspace,
the published artifact, and the custom-domain cache is recorded in
`.agents/memory/published-artifact-sync.md`. It is a release-verification
boundary and must not be used to claim live parity from source/tests alone.

## Current audit continuation — live detail/runtime parity re-audit, 2026-09-07

Fresh Chrome verification contradicted the earlier closure evidence. The live
collection route displays the global content-load failure; the live piece route
does not reliably render the PHP piece-stage experience; and the PHP reference
shows thumbnails, concise excerpts, immersive/embed controls, version context,
and a single lower-right light/dark icon toggle that the rewrite does not yet
match. The live JSON endpoints can individually return data, so this is a
frontend orchestration/deployed-artifact parity problem, not proof that the CMS
rows are absent.

### Ordered issue manifest

| Order | Issue | Classification / status | Dependencies | Exact next action |
|---:|---|---|---|---|
| 1 | [#68](https://github.com/cfornesa/augment-humankind-react-node/issues/68) | workflow/infrastructure-defect / COMPLETE / CLOSED / P0 | none | Complete; QA PASS and remote closure verified. |
| 2 | [#65](https://github.com/cfornesa/augment-humankind-react-node/issues/65) | implementation-defect / OPEN / REOPENED / P0 | none (formerly #68) | PM: groom detail loading, thumbnails, gallery views, embeds, and immersive routes. |
| 3 | [#66](https://github.com/cfornesa/augment-humankind-react-node/issues/66) | implementation-defect / OPEN / REOPENED / P1 | #65, #68 | PM: groom admin-configured theme default and single PHP-compatible icon toggle. |
| 4 | [#67](https://github.com/cfornesa/augment-humankind-react-node/issues/67) | implementation/verification defect / COMPLETE / CLOSED / P1 | #66, #68 | Complete for the reconciled admin-shell scope; remote closure verified. |
| 5 | [#56](https://github.com/cfornesa/augment-humankind-react-node/issues/56) | implementation-defect / OPEN / REOPENED / P1 | #67, #68 | PM: groom PHP generation/refinement/version-review parity. |
| 6 | [#57](https://github.com/cfornesa/augment-humankind-react-node/issues/57) | implementation-defect / OPEN / REOPENED / P1 | #56 | Dependency-blocked until #56 is reverified. |

### Duplicate and blocker report

- #65 and #66 are existing issues reopened because fresh runtime evidence
  contradicts their prior QA closure; no duplicate issues were created.
- #56 and #57 already own the generation and plan-preview-approve workflows
  explicitly requested by the user; they were reopened rather than split or
  duplicated.
- The collection failure is a current implementation defect: the frontend
  requests an unavailable comments resource even when comments are disabled,
  allowing one 404 to reject the entire detail-page `Promise.all`.
- The individual live render API response is available, but browser rendering
  still needs a complete piece-stage/asset verification pass. This remains an
  implementation investigation in #65, not a new deployment issue yet.
- No Docker issue was created: the PHP checkout has no Compose/Docker runtime;
  its local PHP server is available, while Docker Desktop has no applicable
  container.

### Durable memory

The optional-resource/global-load failure and the requirement to compare detail
pages through the PHP piece-stage contract are recorded in
`.agents/memory/public-detail-loading-boundary.md`.

## Current audit continuation — local runtime defect and reopened parity work

The PHP reference was launched successfully at `http://127.0.0.1:8080` and
visibly renders populated portfolio data, navigation, theme control, and
progressive gallery sections. The React rewrite at `http://127.0.0.1:5173`
renders the reported failure because its API returns `database_not_configured`:
the root `npm run dev` launcher does not load `.env`. Docker Desktop is active,
but the PHP checkout contains no Compose/Docker definition or applicable
container. The live HTTPS rewrite currently renders populated navigation and
portfolio data, so deployed and local runtime state must be verified separately.

### Ordered issue manifest

| Order | Issue | Classification / status | Dependencies | Exact next action |
|---:|---|---|---|---|
| 1 | [#68](https://github.com/cfornesa/augment-humankind-react-node/issues/68) | workflow/infrastructure-defect / COMPLETE / CLOSED / P0 | none | Complete; QA PASS, commit `cf9974b`, and remote closure verified. |
| 2 | [#65](https://github.com/cfornesa/augment-humankind-react-node/issues/65) | implementation/verification defect / COMPLETE / CLOSED | none (formerly #68) | Complete; QA PASS, commit `02b80c3`, and remote closure verified. |
| 3 | [#66](https://github.com/cfornesa/augment-humankind-react-node/issues/66) | implementation/verification defect / COMPLETE / CLOSED | #65, #68 | Complete; QA PASS, commit `334035c`, and remote closure verified. |
| 4 | [#67](https://github.com/cfornesa/augment-humankind-react-node/issues/67) | implementation/verification defect / COMPLETE / CLOSED | #66, #68 | Complete; QA PASS, commit `da35144`, and remote closure verified. |

### Duplicate and blocker report

- #68 is distinct from #65–#67: it is a repeatable launcher defect that
  prevents the rewrite from reaching its configured CMS data at all.
- #65–#67 were reopened rather than duplicated because their prior QA comments
  claimed completion while relying on unconfigured local empty/error states;
  the current user evidence and PHP comparison contradict complete parity.
- No new Docker issue was created: the PHP repo has no Docker/Compose runtime,
  and the applicable PHP launcher already works.
- Production/shared data remains read-only; no mutation or fixture cleanup was
  attempted.

### Durable memory

The launcher/data-loading boundary is recorded in
`.agents/memory/local-runtime-environment.md`, linked to #68. Existing
`parity-completeness-boundary.md` remains linked to #65–#67.

## PHP-to-React completeness audit — 2026-09-06

Project: `cfornesa/augment-humankind-react-node`. The PHP application under
`legacy/` is read-only product-reference material. GitHub enumeration was
authenticated and found no open issue before this pass; the three issues below
were created during this authorized reconciliation.

### Ordered issue manifest

| Order | Issue | Goal | Dependencies | Status | Next action |
|---:|---|---|---|---|---|
| 1 | [#65](https://github.com/cfornesa/augment-humankind-react-node/issues/65) | Restore consistent public route ownership plus gallery, carousel, embed/share, and immersive interactions. | None | COMPLETE / CLOSED | QA PASS posted; remote closure verified; local task reconciled. |
| 2 | [#66](https://github.com/cfornesa/augment-humankind-react-node/issues/66) | Translate the public visual system and add visitor light/dark/system control. | #65 inventory | COMPLETE / CLOSED | QA PASS posted; remote closure verified; local task reconciled. |
| 3 | [#67](https://github.com/cfornesa/augment-humankind-react-node/issues/67) | Restore full admin-console IA, workflow, and visual parity. | #65 inventory, #66 tokens | COMPLETE / CLOSED | QA PASS posted; remote closure verified; local task reconciled. |

### Evidence, duplicate decision, and triage

| Finding | Classification | Coverage decision | Evidence / boundary |
|---|---|---|---|
| PHP legacy aliases lack a single route ownership model: portfolio aliases use server/Vite redirects, while the Vite helper omits `/immersive/exhibits/{slug}`. | implementation-defect | #65 | Static audit of `apps/api/src/redirects.ts`, `apps/web/vite.config.ts`, and React classifier; verify deployed and development behavior. |
| PHP portfolio implements progressive batches, carousel, embed/share, and immersive-gallery interactions; React has generic lists and isolated iframe views. | implementation-defect | #65 | PHP views and `immersive-gallery.js`; retain sandbox and device-permission limits. |
| PHP has a dedicated public design system and a persisted `data-theme` toggle; React has 139 generic CSS lines and only site-default/OS mode. | implementation-defect | #66 | 2,626 PHP public CSS lines vs. 139 React style lines; no visitor toggle exists. |
| PHP has a dedicated responsive admin console; React protects many forms but has no comparable admin shell or design system. | implementation-defect | #67 | 1,985 PHP admin CSS lines and admin nav/theme controls vs. generic React layout. |
| Existing closed route/theme/admin API issues claim completion. | duplicate / already-covered API work only | Do not reopen | Their API/security/data evidence remains valid but does not cover component, interaction, or visual acceptance. |
| PHP production data and admin browser state are not safe test targets. | verification-boundary | No new issue | Use read-only public captures and isolated fixtures; no live mutation or credential exposure. |

### Dependency rationale and unresolved boundaries

#65 was first because #66 and #67 need a truthful component/screen inventory.
#66 supplies reusable public tokens and theme-control patterns but must not
block protected API work. #67 follows the same visual tokens while separately
proving operator workflows. No source/schema/OAuth/vendor decision changed.
The remaining verification boundary is safely obtaining representative PHP
visual captures and isolated authenticated admin fixtures; it does not block
the completed local parity batch or production readiness assessment.

## Current reconciliation — after successful republish

Project: `cfornesa/augment-humankind-react-node`.

Authenticated GitHub enumeration now reports no open issues. #64, the Replit
schema-gate repair, is closed after QA PASS and published smoke. #53 is closed
as completed; its prior
verification-boundary wording in older task sections is superseded by the
published Cloud Run evidence recorded on the issue.

### Ordered manifest

| Order | Issue | Class / status | Dependencies | Next action |
|---:|---|---|---|---|
| 1 | [#64](https://github.com/cfornesa/augment-humankind-react-node/issues/64) | P0; COMPLETE / QA PASS / CLOSED | #61/#62/#63 closed; no dependency blocker | Complete: both repairs, republish, and six-route credential-free smoke passed |

### Distillation findings

- #64 was the only actionable open issue; no duplicate or separate backlog item
  was found for the `ai_personas_user_id_fkey` conflict. It was covered by the
  same schema-gate repair scope and migrations `0005`/`0006`, then closed after
  QA PASS.
- The failed FK statement is an implementation/deployment schema-drift defect,
  not permission to copy development data to production. Both repairs are
  idempotent and preserve rows.
- The published smoke now proves `/health/database`, `/api/site`,
  `/api/navigation`, `/api/pages`, and the public shell remain healthy after
  the new artifact.
- No new memory topic is needed: the existing production PostgreSQL parity and
  migration/deployment topics already define the durable constraint.

### Session completion rollup

- Discovered: 1 current actionable issue (#64)
- Completed / QA PASS / CLOSED: 1
- Blocked: 0
- Dependency-blocked: 0
- Handed-off: 0
- Missing terminal status: 0
- New actionable follow-ups: 0; duplicate risk: reconciled; issue creation
  pending authorization: 0

## Production parity remediation — 2026-09-06

This section supersedes the previous “all terminal” manifest. The project is
`cfornesa/augment-humankind-react-node`; the former PHP/MySQL application is
the authoritative contract for retained data and behavior, while Replit
PostgreSQL must become the complete production replica.

### Evidence

- Read-only production probes on 2026-09-06: an earlier published artifact
  returned `/health/database` 503 `connection_failed`; after the authorized
  republish, `/health/database`, `/api/site`, `/api/navigation`, and
  `/api/pages` all returned 200, while the smoke classifier reported
  `empty_content`. This is now a retained-data/parity blocker, not a live
  connection failure.
- `npm run check` passes with local listener permission: 235 API tests, 16 web
  tests, build, safety, and discovery inventory. The unprivileged sandbox run
  cannot bind loopback sockets and fails before assertions; that is a
  verification boundary, not a product defect.
- The guarded source-to-disposable-target rehearsal now reconciles 41 mapped
  MySQL tables into loopback PostgreSQL with zero count, digest, or orphan
  mismatches on both initial import and replay. `npm run db:postgres:verify`
  independently passes migration replay, rollback, media, concurrency, and
  representative-flow checks.
- Live GitHub verification after the current pass found #61, #62, and #63
  closed with state reason `completed`; no duplicate issue was found.

### Ordered issue manifest

| Order | Issue | Class / status | Dependencies | Exact next action |
|---:|---|---|---|---|
| 1 | [#61: Restore production PostgreSQL availability and public content](https://github.com/cfornesa/augment-humankind-react-node/issues/61) | P0 implementation/deployment defect; QA PASS / CLOSED | none | Complete: approved retained-content cutover and final published smoke passed; 41 mapped tables reconciled with zero mismatches/orphans. |
| 2 | [#62: Rehearse and verify MySQL-to-PostgreSQL data parity](https://github.com/cfornesa/augment-humankind-react-node/issues/62) | P0 implementation + verification boundary; QA PASS / CLOSED | #61 for production validation | Complete: guarded source-to-disposable-target rehearsal and approved production parity verification passed with 41 mapped tables, replay, zero mismatches/orphans, and recovery evidence. |
| 3 | [#63: Add production-safe database and parity observability](https://github.com/cfornesa/augment-humankind-react-node/issues/63) | P1 workflow/infrastructure; QA PASS / CLOSED | #61 | Complete: classifier tests, operator runbook, and final successful credential-free published smoke are reconciled. |

Archived criterion-ready records:
`_docs/task-records/p0-production-postgres-availability.md`,
`_docs/task-records/p0-mysql-postgres-data-parity.md`, and
`_docs/task-records/p1-production-parity-observability.md`.

### Duplicate, blocker, and boundary report

| Finding | Classification | Coverage decision | Why |
|---|---|---|---|
| Published process is live but DB-backed content fails | implementation/deployment defect | New #61 | Closed #53 was a historical runtime gate and has no open active-outage remediation scope. |
| Existing MySQL-only rehearsal does not establish PostgreSQL data parity | implementation defect + verification boundary | New #62 | Closed #52/#54 reports retain the gap; a schema/synthetic harness is not a source-data migration. |
| Liveness can stay green while required public content is unavailable | workflow/infrastructure defect | New #63 | No current production-safe smoke contract checks this condition. |
| Sandbox cannot bind test listeners | verification boundary | No issue | The identical check passes once local listener permission is available; repository CI already permits it. |
| Production DB credentials/log details | verification boundary | #61 | Must be inspected redacted during an authorized deployment investigation; no credential exposure is permitted. |

### Durable context and handoff

Added `.agents/memory/production-postgres-parity.md` and indexed it in
`MEMORY.md`. The batch was processed sequentially through PM → engineer → QA →
issue reconciliation. #61, #62, and #63 are closed after the approved
production cutover, full parity verification, and successful published smoke.
No new follow-up issue was created because no actionable work remained outside
the selected issue scope.

This section supersedes historical status and ordering below. Scope is one
project, `cfornesa/augment-humankind-react-node`: groom open issues for
functional authentication, environment variable reconciliation, and database parity.

## Evidence and boundaries

- Rewrite HEAD: `4449c5a` (`Restore combined blog filters and persistent site-search controls (#58)`).
- Authenticated GitHub enumeration confirmed:
  - Issues #54 (PostgreSQL), #55 (CI), #56 (Artwork parity), #57 (Agentic piece authoring), #58 (Blog/search filters), and #53 (AH-16 deployment) are all CLOSED.
  - Active open issues: #60 (`Enable OAuth sign-in with a supported provider`) and #59 (`Enable production email delivery for sign-in and contact flows`).
- Worktree is clean; `.env.example` reconciled with `CRON_SECRET`, `SESSION_SECRET`, and graceful provider degradation notes.
- Database parity: Local verification runs via `scripts/verify-postgres-harness.mjs` (`npm run db:postgres:verify`) against disposable PostgreSQL; no import or connection to Replit's internal database is required.

## Complete ordered open-issue manifest

| Order | Issue / goal | Dependencies | Priority / status | Duplicate or coverage links | Owner and exact next action |
|---:|---|---|---|---|---|
| 1 | [#60](https://github.com/cfornesa/augment-humankind-react-node/issues/60): Enable OAuth sign-in with a supported provider | Closed #54/#55/#58 | P0; CLOSED / QA PASS (`2d12dff`, `c211847`) | Covers GitHub and Google OAuth; unconfigured providers degrade gracefully and are removed from login UI | Complete: verified by `apps/api/tests/oauth.test.ts` (19/19 passed), `npm run check`, and `replit:verify` |
| 2 | [#59](https://github.com/cfornesa/augment-humankind-react-node/issues/59): Enable production email delivery for sign-in and contact flows | — | P1; CLOSED / RETIRED | Retired in favor of OAuth (#60) per repository owner authorization | Complete: unconfigured SMTP starts cleanly with `config.smtp = undefined`; login UI hides email sign-in |

## Dependency and scope rationale

Both backlog issues have reached terminal status. #60 is completed and verified with passing QA evidence on GitHub. #59 was closed as retired per explicit user authorization.
Unused providers (WordPress, Microsoft, Facebook) and SMTP degrade gracefully in the backend: omitting them does not cause startup failures. The login UI dynamically queries `/api/auth/providers` and renders only configured provider buttons, cleanly hiding unconfigured providers and mail delivery.

## Blocker triage and follow-up decisions

| Finding / current versus required behavior | Class | Coverage decision | Owner / evidence boundary / next action |
|---|---|---|---|
| User lacks access to SMTP email account; contact form and magic link delivery retired in favor of OAuth | decision gate / resolved | Issue #59 closed as retired | Mail engineer: SMTP optional; email sign-in form dynamically hidden when unconfigured |
| Login UI displayed hardcoded buttons for unconfigured providers (Microsoft, Facebook), returning 503 if clicked | implementation-defect / resolved | Covered and resolved by #60 | Auth engineer: `/api/auth/providers` reports active providers; UI only displays configured buttons |
| Replit uses internal PostgreSQL, raising concern over local database parity and import | non-actionable (already architected) | Resolved by #54 | Database engineer: `npm run db:postgres:verify` provides complete local PostgreSQL testability without Replit data export |
| Legacy variables (`RECAPTCHA_*`, `SMTP_ENCRYPTION`, `PLATFORM_*`) in past environment notes | non-actionable | Reconciled in `.env.example` | Operator: use updated `.env.example` containing only active rewrite variables |

---

# Historical task distillation — 2026-09-05 (all issues closed)

## Evidence and boundaries

- Rewrite HEAD: `39c567307c9b2a49e6f792c0620100d30d634869`.
- Read-only sibling reference HEAD: `f94dca489a60c0a407edbade412888f3c23ddf1a`;
  inspected controllers/views and compared the piece controller to `legacy/`.
  Sibling dirty files were not changed. This is local source evidence, not a
  claim that the sibling matches today's remote default branch or live site.
- Read root constraints, task/process/template, linked memory, behavior/route/
  acceptance/migration inventories, source, recent commits, issue bodies and
  #53/#54 QA comments. Authenticated GitHub search found 2 open issues at entry,
  51 closed issues and PR #48 as related history, not a task.
- Existing eight dirty documentation/memory files were preserved; current
  reconciliation is additive and historical evidence remains below.
- Prior smoke/QA evidence is retained with its original scope. No application
  code, test, dependency, migration, source export, deployment or Git publication
  was performed in this discovery pass. Source inspection does not prove runtime
  parity; the issue matrices require isolated API/database/browser evidence.
- Existing #51 decision, #53 corrections and current documents record
  Replit/PostgreSQL. Older Hostinger/shared-runtime wording is historical for
  this backlog; this pass selects no new platform and makes no schema/API/vendor
  approval. #19 remains closed as not planned.
- User confirmed **plan → preview → approve changes**. Initial named template
  region/source-selection scope is proposed in #57; a universal layer graph is
  an alternative requiring separate review.

## Complete ordered open-issue manifest

| Order | Issue / goal | Dependencies | Priority / status | Duplicate or coverage links | Owner and exact next action |
|---:|---|---|---|---|---|
| 1 | [#54 AH-15](https://github.com/cfornesa/augment-humankind-react-node/issues/54): finish PostgreSQL bootstrap, compatibility and full dataset verification | #51/#52 closed | P0; OPEN, PM re-grooming required; implementation + harness defects | Reuse #52 mapping; no new database issue | Database engineer / parity QA: map all six original criteria, then establish guarded empty-target bootstrap and complete PostgreSQL harness |
| 2 | [#55 INFRA-02](https://github.com/cfornesa/augment-humankind-react-node/issues/55): CI and complete local/web/browser/database gates | #54 | P1; PROPOSED, dependency-blocked | #17/#18 remain closed; absent CI/omitted web tests are new evidence | Infrastructure engineer / QA: wire existing checks and #54 harness into required local/CI jobs; record run evidence |
| 3 | [#56 FP-18](https://github.com/cfornesa/augment-humankind-react-node/issues/56): contextual artwork generation/refinement/version review parity | #54/#55 | P1; PROPOSED, dependency-blocked | Reuse closed #14/#15/#22/#32/#33/#34/#42; missing integration, not foundation rebuild | Artwork engineer / parity QA: map full legacy flow to existing schema/API, then complete context and UI together |
| 4 | [#57 AG-01](https://github.com/cfornesa/augment-humankind-react-node/issues/57): agentic piece creation and targeted layer editing | #56 (#54/#55 transitive) | P1; PROPOSED, dependency-blocked | New enhancement; reuses #56 review and persistence primitives | Artwork/AI engineer / security/browser QA: confirm target vocabulary, bounded operations and exact proposal approval matrix |
| 5 | [#58 FP-19](https://github.com/cfornesa/augment-humankind-react-node/issues/58): combined blog filters and persistent search controls | #54/#55 | P2; PROPOSED, dependency-blocked | Closed #6/#7/#12/#13/#21/#24/#28/#30 are foundations; combined-filter gap is distinct | Web/API engineer / parity QA: compare supported legacy parameter matrix and adapt existing API/controls |
| 6 | [#53 AH-16](https://github.com/cfornesa/augment-humankind-react-node/issues/53): published runtime/origin/media/job evidence | #54 for data-backed release acceptance; local issues precede release | OPEN, verification-boundary; later release gate | Retain local QA at 890a2f4; no new deployment issue | Deployment operator / QA: during authorized deployment window capture health, secret isolation, scheduler, restart/redeploy and rollback |

All rows map to `_docs/tasks.md`; full criterion-ready definitions are mirrored
in the current section of `docs/github-issues.md`. GitHub remains the remote
status authority. No issue is closed by this distillation.

## Dependency and scope rationale

#54 already owns the schema, query, migration and data-verification gaps; keep
them together rather than splitting off a second database/harness issue.
Local disposable PostgreSQL is sufficient to make progress. #55 consumes its
command and establishes repeatable regression coverage before product changes;
it does not wait for future #56/#57/#58 tests to exist. Each later feature owns
adding its focused tests. #56 combines backend context/persistence and the
matching UI into one complete authoring workflow. #57 then adds bounded agent
orchestration rather than duplicating generation or building a universal editor.
#58 can technically follow #55, but the selected backlog order prioritizes the
user's authoring request. #53 is deliberately last: published-account evidence
must not stall local work or be treated as permission to deploy.

Next handoff is **PM grooming of the complete #54**, not engineering during
distillation. Process each selected issue through PM → engineer → QA →
reconciliation → verified remote closure before selecting the next. Do not
start #53 prematurely or skip an active blocked issue by silently switching.

## Duplicate and already-covered-work report

- #54 reuses #51/#52 and covers fresh schema, metadata SQL, target guards,
  PostgreSQL import/recovery/concurrency and all-domain reconciliation.
  #52 is closed; remaining target execution is explicitly #54-owned.
- The independent review's omitted-web-suite finding duplicates new #55 and
  produced no second infrastructure issue.
- Two authoring findings (UI wiring and context/version semantics) were merged
  into #56 with all criteria retained. Existing CRUD, templates, accepted-result
  persistence, media, permission and renderer foundations remain covered by
  closed #14/#15/#22/#32/#33/#34/#42.
- Blog/search foundations are covered; only missing combined filters and
  retained control state become #58.
- Other inspected CMS, account, media, feed, moderation and theme functionality
  has implementation and closed coverage. No replacement issues are generated
  solely from old roadmap wording. Device/live-provider evidence is not
  assumed passed and is separated from deterministic local verification.
- Closed set remains #1–#52 excluding #48 (PR): 51 closed issues. #19 remains
  not planned. None is an active dependency to reopen.

## Blocker triage and follow-up decisions

| Finding / current versus required behavior | Class | Coverage decision | Owner / evidence boundary / next action |
|---|---|---|---|
| PostgreSQL migrations assume users/media_files rather than bootstrap all mapped tables | implementation-defect | Existing #54; no child | Database engineer: inspect migrations/postgres/0001–0004; demonstrate empty-target creation and mapped import |
| Metadata SQL uses column_key/extra and unquoted Field/Type aliases for SHOW COLUMNS consumers | implementation-defect | Existing #54; no child | Database engineer/QA: verify actual PostgreSQL user/profile/AI-setting paths and correct dialect semantics |
| Import/recovery/integration suites remain mysql2-based; concurrency SQL uses SLEEP/CONNECTION_ID; migration confirmation lacks independent disposable-target identity | workflow/infrastructure-defect | Existing #54; no child | Database engineer: add guarded PostgreSQL bootstrap/verification command; reject unsafe targets before writes |
| Full sanitized dataset/reconciliation unavailable in current evidence | verification-boundary | Existing #54, using #52 mapping | Parity QA: construct/import isolated sanitized dataset, map all domains/exclusions, verify hashes/routes/media/concurrency/recovery; no Replit account prerequisite |
| .github absent; root and release tests omit existing web suite | workflow/infrastructure-defect | New #55 | Infrastructure engineer: automated local/CI matrix; `npm test --workspace @augment-humankind/web` must be included; remote run evidence required |
| Actual source/context/refinement review and optional version fields are not connected end to end | implementation-defect | New #56; merged UI/API findings | Artwork engineer/QA: complete eight-criterion source-to-browser matrix using deterministic doubles and isolated PostgreSQL |
| Multi-step agent and explicit layer target model absent | enhancement; dependency-blocked | New #57 after #56 | PM: review template-region versus universal-graph alternatives; implement approved plan/preview/approve boundary only |
| Blog combined filters ignored; search form loses type/sort | implementation-defect | New #58 | Web/API engineer: legacy parameter matrix, bounded implementation, URL-state/browser/visibility tests |
| Replit published environment/scheduler/restart/rollback not observed | verification-boundary | Existing #53; no child | Operator: capture only during separately authorized deployment window; no local engineering blocker |
| New issue prerequisites not yet terminal | dependency-blocked | Explicit dependencies above; no extra blocker tickets | PM: select #54 first and preserve full issue lifecycle |
| Live provider/device behavior, API/schema/target vocabulary choices | verification/decision boundary | #56/#57 criterion gates; no vendor/decision-only duplicates | PM reviews necessary contracts; QA uses doubles until separately authorized live checks |
| Stale historical statuses and duplicate proposal evidence | non-actionable as product work | Reconciled by current manifest; no issue | Future sessions use this current section and remote state, not historical “open” text |

## Durable memory and reconciliation result

Existing topics were extended, not duplicated:
`ai-and-provider-failures.md` records proposal-bound approval and the distinction
between source refinement and general layer graphs (#56/#57);
`hosting-target-and-data-portability.md` records local PostgreSQL harness and
target-identity boundaries (#54/#55/#53). The memory index links the authoring
constraint. Other linked authentication, integrity and legacy-contract topics
continue to apply.

Result: **6 open issues: 2 updated, 4 created; 0 reopened, 0 closed,
0 issue-creation-pending-authorization items, 0 unclassified discovered gaps.**
All discovered actionable findings have linked issue coverage and next actions.
This is a source-based backlog handoff, not a new QA PASS or production-readiness
claim.

---

## Historical distillation records (superseded status; preserve evidence)

# Task distillation — 2026-08-30

Reconciled local backlog manifest for the Augment Humankind React/Node
rewrite. This is the criterion-ready local source for repository GitHub issue
reconciliation; it is not itself a GitHub issue. Issue creation is supported
from this repository when access is valid. The connector created the original
roadmap issues and the later full-parity children. This pass additionally
created issue #47 for the shared-MySQL concurrency/runtime configuration gap.
The 2026-08-31 parity audit also created #49 for cross-domain CMS trash
workflows and #50 for applying persisted public copy/theme data in the visitor
runtime.

## Evidence and tooling boundary

Sources: `_docs/tasks.md`, `BACKLOG.md`, `docs/github-issues.md`,
`docs/local-mvp-scope.md`, `docs/acceptance-matrix.md`,
`docs/security-model.md`, `docs/testing-strategy.md`, and the discovery files
`docs/legacy-inventory.md`, `docs/route-matrix.md`,
`docs/behavior-crosswalk.md`, `docs/database-migration.md`, and
`docs/pre-implementation-runbook.md`. Durable constraints are linked from the
indexed topics in `.agents/memory/`.

Worktree evidence: `main` tracks `origin/main`; the current worktree contains
the user's uncommitted documentation and task-reconciliation changes. Those
changes were preserved and not committed by this pass.

GitHub enumeration was verified with `gh auth status`, `gh repo view`, and
`gh issue list --state all --limit 100 --json number,title,url,state,labels,body`.
The active `cfornesa` account is authenticated through the keychain, the exact
private repository is `cfornesa/augment-humankind-react-node`, Issues are
enabled, and 25 project issues are present, including AH-13/#51, AH-14/#52,
AH-16/#53, and AH-15/#54. AH-06c/#5 and AH-12b/#18 are closed; #51, #52,
#53, and #54 are the open rewrite issues. Former Hostinger issue #19 is closed
as not planned and retained only in durable memory. No credential
values belong in chat, source, or this manifest.

### Interpretation of pending parity rows

Pending or unreviewed route and behavior rows are not capability exclusions.
The legacy PHP router/controllers, checked-in schema and migrations, and
approved live-database read evidence provide the blueprint for adapting every
preserved operation into React/Node. A row remains open until its adapted
implementation and acceptance evidence are complete; only an explicit product
decision may defer or retire it.

## Complete issue manifest

## Backlog-session reconciliation — 2026-09-01

The current authenticated audit found four open issues: #51, #52, #53, and
#54. The former Hostinger issue #19 is closed as not planned and is retained
only in durable memory. #51 is ready for PM
grooming under the user-approved Replit/PostgreSQL decision; #52, #53, and #54
are ready for sequential implementation after the #51 contract-grooming pass.
No duplicate or new actionable follow-up was discovered, and no application
implementation or dependency change was started. The full
terminal-status manifest and exact next actions are recorded in
`.local/tasks/backlog-session-manifest.md`.

All non-completed entries now have actual GitHub issues. Completed items are
not duplicated; AH-02 now has the user-supplied account evidence recorded,
while the former AH-12c/#19 Hostinger alternative is closed as not planned and
is not part of the rewrite backlog. The 2026-09-01 distillation added
AH-13/#51 for the selected Replit architecture and deployment prerequisites and AH-14/#52 for a
reversible exact-content migration plan; AH-15/#54 and AH-16/#53 now capture
the PostgreSQL and portable-runtime implementation gaps. All four are open and
no implementation was started.

| ID | GitHub issue |
|---|---|
| AH-02 | [#1](https://github.com/cfornesa/augment-humankind-react-node/issues/1) |
| AH-03 | [#2](https://github.com/cfornesa/augment-humankind-react-node/issues/2) |
| AH-04 | [#3](https://github.com/cfornesa/augment-humankind-react-node/issues/3) |
| AH-05 | [#4](https://github.com/cfornesa/augment-humankind-react-node/issues/4) |
| AH-06c | [#5](https://github.com/cfornesa/augment-humankind-react-node/issues/5) |
| AH-07 | [#6](https://github.com/cfornesa/augment-humankind-react-node/issues/6) |
| AH-07a | [#7](https://github.com/cfornesa/augment-humankind-react-node/issues/7) |
| AH-07b | [#8](https://github.com/cfornesa/augment-humankind-react-node/issues/8) |
| AH-08 | [#9](https://github.com/cfornesa/augment-humankind-react-node/issues/9) |
| AH-09 | [#10](https://github.com/cfornesa/augment-humankind-react-node/issues/10) |
| AH-09a | [#11](https://github.com/cfornesa/augment-humankind-react-node/issues/11) |
| AH-10 | [#12](https://github.com/cfornesa/augment-humankind-react-node/issues/12) |
| AH-10a | [#13](https://github.com/cfornesa/augment-humankind-react-node/issues/13) |
| AH-11 | [#14](https://github.com/cfornesa/augment-humankind-react-node/issues/14) |
| AH-11a | [#15](https://github.com/cfornesa/augment-humankind-react-node/issues/15) |
| AH-12 | [#16](https://github.com/cfornesa/augment-humankind-react-node/issues/16) |
| AH-12a | [#17](https://github.com/cfornesa/augment-humankind-react-node/issues/17) |
| AH-12b | [#18](https://github.com/cfornesa/augment-humankind-react-node/issues/18) (closed) |
| AH-13 | [#51](https://github.com/cfornesa/augment-humankind-react-node/issues/51) |
| AH-14 | [#52](https://github.com/cfornesa/augment-humankind-react-node/issues/52) |
| AH-15 | [#54](https://github.com/cfornesa/augment-humankind-react-node/issues/54) |
| AH-16 | [#53](https://github.com/cfornesa/augment-humankind-react-node/issues/53) |
| INFRA-01 | [#47](https://github.com/cfornesa/augment-humankind-react-node/issues/47) |

| Order | ID | Goal | Dependencies | Status | Owner / QA | Linked durable topics |
|---:|---|---|---|---|---|---|
| 1 | AH-01 | Reconcile the rewrite plan and PM → engineer → QA workflow. | — | COMPLETE | PM / repository review | `AGENTS.md`, `_docs/process.md` |
| 2 | AH-03 | Reconcile the live database read-only and isolate write-test verification. | Isolated test target | IN PROGRESS | Engineer / migration-security QA | migration, security, integrity |
| 3 | AH-04 | Complete route, API, role, content, media, job, algorithm, and test inventory against the live schema. | — | COMPLETE | PM + engineer / parity QA | legacy contracts |
| 4 | AH-05 | Classify every capability preserve, redesign, defer, or retire. | AH-04 | COMPLETE | PM / product review | legacy contracts, auth, media, AI |
| 5 | AH-06 | Approve architecture and dependency direction. | AH-04, AH-05 | COMPLETE | Human + PM / architecture QA | `DECISIONS.md`, dependencies |
| 6 | AH-06a | Provide database-independent React/Vite + Express workspace and root dev command. | AH-06 | COMPLETE | Engineer + QA | collaboration |
| 7 | AH-06b | Keep install, build, typecheck, test, dev, and shutdown reproducible. | AH-06a | COMPLETE | Engineer / repository QA | collaboration |
| 8 | AH-06c | Establish safe config, redacted diagnostics, errors, payload bounds, and readiness boundaries. | AH-06b | COMPLETE | Engineer / security QA | security, migration |
| 9 | AH-07 | Implement accessible public shell, settings, navigation, loading/error states, and responsive behavior. | AH-06c, AH-04, AH-05 | COMPLETE | Engineer / browser-accessibility QA | accessibility, legacy contracts |
| 9a | AH-07-mobile | Verify and harden the public shell at narrow mobile widths. | AH-07 | COMPLETE | Engineer / browser-accessibility QA | accessibility, responsive behavior |
| 10 | AH-07a | Implement approved public routes, canonical links, not-found behavior, and permanent redirects. | AH-07, route review | COMPLETE | Engineer / route QA | legacy contracts |
| 11 | AH-07b | Define approved read API, schemas, errors, bounds, and typed client. | AH-06c, AH-07a | COMPLETE | Engineer / API QA | auth boundaries, integrity |
| 12 | AH-08 | Add sessions, local identities, profiles, roles, admin authorization, CSRF, and rate limits. | AH-03, AH-07b, auth approval | COMPLETE | Engineer / security-API QA | auth, security |
| 13 | AH-09 | Implement CMS pages, drafts, publishing, system protections, ordering, concurrency, and audit records. | AH-03, AH-08, AH-07a | COMPLETE | Engineer / migration-browser QA | integrity |
| 14 | AH-09a | Implement bounded, inspected, owned media upload, delivery, replacement, deletion, and migration handling. | AH-03, AH-08, media decision | PROPOSED | Engineer / upload-security QA | media, integrity |
| 15 | AH-10 | Implement posts, categories, comments, moderation, publication times, and public rendering. | AH-09 | COMPLETE | Engineer / API-browser QA | integrity |
| 16 | AH-10a | Implement feeds, bounded search, scheduled publishing, and idempotent jobs. | AH-10, job decision | COMPLETE | Engineer / contract-failure QA | integrity, AI failures |
| 17 | AH-11 | Implement artwork, versions, provenance, collections, ownership, and bounded exports. | AH-09a, schema/media decisions | COMPLETE | Engineer / migration-API-browser QA | deterministic rendering, integrity |
| 18 | AH-11a | Add deterministic AI boundaries, camera/audio permissions, immersive fallbacks, and reduced motion. | AH-11, provider/browser decisions | PROPOSED | Engineer / provider-accessibility-browser QA | AI, media, accessibility |
| 19 | AH-12 | Build repeatable legacy migration and reconciliation with provenance/media integrity. | AH-03, AH-09, AH-09a, AH-10, AH-11 | PROPOSED | Engineer / migration QA | migration, integrity |
| 20 | AH-12a | Complete security, API, migration, browser, accessibility, backup/restore, and release verification. | Prior implementation items | PROPOSED | QA / engineer fixes findings | security, accessibility, collaboration |
| 21 | AH-02 | Verify account-specific Hostinger runtime, database, operations, and cron. | Deployment consideration | COMPLETE | PM + engineer / deployment QA | deployment-time questions remain explicitly recorded |
| 22 | AH-12b | Reconcile and maintain the GitHub issue set. | AH-12a, repository-access verification | COMPLETE | PM / CI QA | collaboration |
| 24 | AH-13 | Confirm Replit production architecture and deployment prerequisites. | User-approved Replit/PostgreSQL direction | READY | PM + engineer / deployment-data QA | Account-specific deployment observations are a later release gate | Groom and document the local Replit runtime contract |
| 25 | AH-14 | Plan and verify reversible migration of existing MySQL content to the selected Replit runtime. | AH-13 contract grooming, AH-12/#16 local migration machinery | READY | engineer / migration-data QA | Implementation dependency only; no production writes | Build mapping matrix after #51 grooming |
| 26 | AH-16 | Implement a portable Replit runtime and split frontend/API boundary. | AH-13 contract grooming | IN PROGRESS | engineer / deployment-security-browser QA | Deployment-account evidence is a later production-readiness gate | Runtime, origin, secret, media, and job verification |
| 27 | AH-15 | Provide PostgreSQL persistence compatibility for the Replit target. | AH-13 contract grooming, AH-14 mapping | VERIFICATION-BOUND | engineer / PostgreSQL-migration QA | Full disposable application-dataset PostgreSQL route/concurrency/parity gate | Run isolated Replit PostgreSQL dataset checks |

## Criterion-ready definitions

The complete implementation definitions for AH-06b, AH-06c, and AH-07 through
AH-12 are in `docs/github-issues.md`. The discovery definitions below close
the only missing criterion-ready coverage.

Before changing discovery evidence, run `npm run discovery:verify`. It checks
that the route catalog, route matrix, handler catalog, reconciled source
column inventory, and behavior crosswalk remain internally complete at 323
route declarations, 49 tables, 590 live columns, and 13 classified domains.
It does not connect to or modify any database and does not replace required
human review of the crosswalk.

### INFRA-01 — Shared MySQL concurrency and coexistence runtime

Status: PROPOSED; linked to [#47](https://github.com/cfornesa/augment-humankind-react-node/issues/47).
The PHP and React/Node applications are two clients of the same MySQL backend
during the replacement period. The current API pool is hard-coded to five
connections and the normal root launcher strips `DB_*`/`REWRITE_DATABASE_URL`,
which prevents the intended shared-database runtime. This is an
implementation/infrastructure defect, not a permission blocker.

Goal: allow explicit shared-database runtime configuration and safe concurrent
Node workers/processes without pool exhaustion making the API unavailable.
Acceptance: configurable bounded pool, queued wait behavior, keepalive and
timeouts, aggregate worker-budget documentation, local concurrency/config
tests, and no credential leakage. Host-specific connection limits remain a
verification boundary until account evidence exists.

### AH-01 — Reconcile the project plan

Goal: make the React/Node rewrite map the only actionable plan. Acceptance:
`_docs/process.md` points to `_docs/tasks.md`; inherited Django/animation work
is not actionable; `legacy/` is read-only; `BACKLOG.md` and `_docs/tasks.md`
agree. Out of scope: implementation, database access, deployment, and
publication. Next action: none; retain completion evidence.

### AH-03 — Isolate development databases

Status: COMPLETE for database isolation and controlled local import. The local
rewrite target uses `LOCAL_DB_*`, the live source is read-only, and
`npm run db:test:reset` rebuilds the deterministic `<LOCAL_DB_NAME>_test`
target from the sanitized local copy. The corrected exporter was imported twice
into the local target; all 41 non-secret tables, key row counts, media-byte
aggregates, and foreign-key orphan checks were verified.

Goal: enable database-backed work without touching the copied PHP target.
Acceptance is satisfied for local development: the approved rewrite target and
deterministic disposable test target exist, ignored environment files remain
distinct, and a sanitized read-only export/import was verified without secrets.
Full row-level migration reconciliation remains under AH-12. Out of scope:
production migration, schema redesign, and deployment.

### AH-04 — Inventory the legacy application

Goal: make parity implementable from reviewed evidence. Acceptance:
`docs/legacy-inventory.md` is source-reviewed; `docs/route-matrix.md` covers
all catalog declarations with method, path, status/content type, redirect,
auth/role, feature gate, disposition, and evidence; the schema map reconciles
with the ordered setup manifest; roles, content, media, admin, flags, jobs,
algorithms, APIs, and tests each have evidence or an explicit gap. Out of
scope: route rewrites and mutating/live legacy requests. Next action: fill the
route matrix and schema map in a safe environment.

### AH-05 — Build the behavior crosswalk

Goal: obtain an explicit product disposition for every core capability.
Acceptance: each inventory capability is preserve, redesign internally, defer,
or retire; each classification has evidence and required URL/API/schema/OAuth/
vendor approval notes; no core capability is unclassified; uncertain camera,
audio, immersive, export, and provider behavior remains an evidence gap.
Out of scope: implementing deferred capabilities or selecting unapproved
contracts. Next action: human-review the crosswalk and record decisions.

## Duplicate and covered-work report

- AH-06b is already covered by the completed task and its staged definition;
  no duplicate.
- AH-06c appears in `BACKLOG.md`, `_docs/tasks.md`, and
  `docs/github-issues.md`; it remains one active task.
- AH-07–AH-12 are umbrella labels in `_docs/tasks.md`; their single staged
  decompositions in `docs/github-issues.md` are covered records, not extras.
- AH-02 is intentionally deferred in all local sources; it is not missing.
- Remote duplicate comparison is complete against the authenticated Issues
  tab; no unlisted duplicate was found in the current issue set; #47 is the
  newly created, non-duplicate concurrency task.

## Dependency/order rationale

Finish safety and discovery first: AH-03 protects data, AH-04 supplies
compatibility facts, and AH-05 converts them into approved scope. AH-06c then
closes the local runtime/security boundary. The shell and typed API precede
identity and writes; CMS/media precede publishing/artwork; migration waits for
all domains; release verification waits for implementation. AH-02, AH-12b,
and Replit deployment verification is a later publication gate.

## Blocker triage and follow-up decisions

| Item | Class | Follow-up decision | Owner / exact next action |
|---|---|---|---|
| GitHub linkage | resolved | Authenticated GitHub access verified the exact private repository, Issues enabled, and the issue set linked above. | Future sessions: use the authenticated GitHub integration; `gh auth login` is the recovery path. |
| AH-03 write-test target | resolved | The deterministic local target and derived disposable test target are populated from a repeatable sanitized import; the exporter JSON-serializes object-valued columns without changing production. | QA: retain the local-only targets and rerun the guarded import/reset procedure when source data changes. |
| AH-04 schema captures | resolved | AH-04/#3 passed QA after live metadata was recorded (49 tables/590 columns), the prior 533-column source gap was reconciled, `art_piece_categories` provenance was tied to the legacy portfolio-taxonomy migration/setup step, and route/API evidence was verified. | AH-12: use the reconciled inventory when implementing migration and relationship checks. |
| AH-05 review | dependency-blocked | Covered by AH-05; no child issue. | Human/PM: review classifications before activating AH-07. |
| AH-02 hPanel evidence | verification-boundary | Covered by deferred AH-02; no child issue. | PM/engineer: capture plan/runtime/limits/log/restart/DB/cron evidence when deployment is considered. |
| Shared MySQL coexistence and pool sizing | implementation/infrastructure-defect | New criterion-ready issue [#47](https://github.com/cfornesa/augment-humankind-react-node/issues/47); not covered by the existing domain or deployment issues. | Engineer: configure the shared runtime and pool; QA: run concurrent local requests and verify bounded failure behavior. |
| Older document status wording | non-actionable | No issue; `DECISIONS.md` and `docs/dependencies.md` govern selected local stack. | PM: normalize wording during the next relevant grooming pass. |

## Reconciliation result

Every discovered item is complete, covered by one local task, deferred, or
blocked with an owner and next action. No new memory topic is needed: durable
constraints are already indexed under `.agents/memory/`. The authenticated
GitHub integration returned the existing issue set and the new #47 issue. The
shared local MySQL prerequisite is resolved, and the concurrency slice now has
local configuration and concurrent-query evidence. Remaining gates include
behavior crosswalk review and account-specific Hostinger capacity evidence;
Hostinger remains deferred and is not required for local implementation.

## Current full-parity decomposition proposal

The umbrella roadmap has now been investigated against the legacy PHP
controllers, route catalog, schema/migration source, and current React/Node
implementation. The criterion-sized children are recorded in
`docs/full-parity-task-proposal.md` and reconciled into GitHub issues #21–#46.
They are implementation tasks, but their creation does not authorize
implementation or issue closure.

## Approved child-issue reconciliation

On 2026-08-30 the human approved the full-parity decomposition. The
task-distillation pass created and parent-linked child issues #21 through #46
for the independently implementable gaps recorded in
`docs/full-parity-task-proposal.md`. Existing AH issues remain open parent
records; no parent was closed or reopened, and no implementation was
triggered. The created-issue manifest is maintained in the proposal document.

## 2026-08-31 CMS parity audit follow-ups

The sibling `/Users/Fornesus/Code/augment-humankind` PHP repository was
compared read-only with the rewrite's API/UI, route matrix, legacy controller
catalog, and existing closed-issue criteria. Previously created parity issues
#21–#47 were rechecked as covered/closed. Two distinct omissions were found:

| ID | GitHub issue | Current behavior | Desired behavior | Class | Order |
|---|---|---|---|---|---:|
| FP-17a | [#49](https://github.com/cfornesa/augment-humankind-react-node/issues/49) | API trash primitives exist, but the React recycle bin explicitly disables bulk emptying and only exposes permanent deletion for pages. | Match legacy restore, purge, and per-domain empty-trash behavior for all supported content/media types. | implementation-defect | 1 |
| FP-17b | [#50](https://github.com/cfornesa/augment-humankind-react-node/issues/50) | Admin theme/public-copy data is stored and editable, but visitor React output uses hardcoded copy/fixed CSS and does not apply active theme code. | Apply approved persisted copy, tokens, and safely bounded active theme runtime behavior to public pages. | implementation-defect | 2 (technically independent) |

The durable hosting/data-portability constraint is recorded in
`hosting-target-and-data-portability.md`, linked from `MEMORY.md` and issues
#51, #52, #53, and #54. Hostinger current-PHP context is recorded only in that
memory topic. Existing `legacy-product-contracts.md`,
`content-and-data-integrity.md`, `deterministic-rendering.md`,
`media-and-runtime-lifecycle.md`, `accessibility-and-browser-evidence.md`, and
`security-and-secrets.md` cover the remaining constraints. The two new issues
are criterion-ready and authorized; neither was implemented in this pass.

## Current ordered issue manifest for backlog-session

| Issue | URL | Backlog entry | Dependencies | Scope | Status | Blocker/follow-up | Owner/next action |
|---|---|---|---|---|---|---|---|
| #49 FP-17a | [GitHub](https://github.com/cfornesa/augment-humankind-react-node/issues/49) | `_docs/tasks.md`, `docs/github-issues.md` | AH-09/#10, AH-09a/#11, AH-10/#12, AH-11/#14 | Cross-domain CMS trash UI/API and isolated verification | closed / QA PASS | Focused API test, typecheck, and build passed; full suite sandbox bind failure classified separately | Reconciled: GitHub issue closed after QA comment |
| #50 FP-17b | [GitHub](https://github.com/cfornesa/augment-humankind-react-node/issues/50) | `_docs/tasks.md`, `docs/github-issues.md` | AH-07/#6, #21, #41 | Persisted public copy/theme runtime application | completed / QA PASS | Approved opaque-origin sandbox/CSP boundary implemented and verified | Reconciled: GitHub issue closed after QA PASS |
| #51 AH-13 | [GitHub](https://github.com/cfornesa/augment-humankind-react-node/issues/51) | `_docs/tasks.md`, `docs/github-issues.md`, `.local/tasks/ah-13-replit-runtime-contract.md` | User-approved Replit/PostgreSQL direction | Replit runtime and local deployment contract | closed / QA PASS | Account-specific observations are later deployment evidence, not implementation prerequisites | Reconciled: GitHub closed after QA PASS |
| #52 AH-14 | [GitHub](https://github.com/cfornesa/augment-humankind-react-node/issues/52) | `_docs/tasks.md`, `docs/github-issues.md` | #51 contract complete, AH-12/#16 local migration machinery | Reversible exact-content migration to Replit PostgreSQL | closed / QA PASS | Final PostgreSQL execution is linked to #54; no platform-selection blocker | Reconciled: GitHub closed after QA PASS |
| #54 AH-15 | [GitHub](https://github.com/cfornesa/augment-humankind-react-node/issues/54) | `_docs/tasks.md`, `docs/github-issues.md` | #51 contract complete, #52 mapping | PostgreSQL driver/schema/query compatibility | HANDED-OFF / VERIFICATION-BOUND | Full disposable application-dataset PostgreSQL route/concurrency/parity gate | Replit data QA: run isolated PostgreSQL dataset checks |
| #53 AH-16 | [GitHub](https://github.com/cfornesa/augment-humankind-react-node/issues/53) | `_docs/tasks.md`, `docs/github-issues.md` | #51 contract grooming | Replit runtime and portable split frontend/API boundary | HANDED-OFF / VERIFICATION-BOUND | Deployment-account evidence is a later production-readiness gate | Replit deployment QA: verify published runtime/restart/rollback matrix |

Order was #49 → #50 → #51 → #52 → (#53 and #54 in parallel). Former #19 was
closed as not planned and moved to durable memory: parity implementation precedes the
Replit deployment contract, the confirmed contract precedes exact-content data
migration, and the runtime and PostgreSQL tracks can then proceed in parallel.
The historical issues (#1–#18 and #20–#47) remain reconciled closed
records, and #49/#50 are closed after QA. The merge PR #48 is not an issue.
Final distillation counts for this pass: 2 open issues, 0 duplicates, 0
pending-authorization items, and 0 unclassified gaps. The corrected order is
#51 and #52 reconciled closed, then #54, followed by #53 as their implementation dependencies permit;
#19 is not part of the rewrite backlog. Account-specific Replit
deployment evidence remains a later release gate.

## 2026-09-08 — PHP visual-parity corrective distillation

**Actual distillation owner:** Codex GPT-5.6 Luna at Medium reasoning.

### Read-only evidence inspected

- Owner screenshots: the home route includes a rightmost wrapped `Sign in` and
  rewrite-only `Published pages` / `Site content`; `/portfolio` displays a
  large `THUMBNAIL UNAVAILABLE` block and browser-default blue/underlined
  Browse-all link; an ordinary piece displays oversized `EMBED` and `Copy
  embed` actions followed by Versions ahead of the version context.
- Current production, anonymously, at `/pieces/123`: accessibility tree and
  screenshot confirm `stage → EMBED → Copy embed → Versions → Current version
  context → Download complete piece`.
- PHP source, read-only: `legacy/public/app/views/partials/header.php` uses
  the profile/menu affordance; `legacy/public/app/views/portfolio/gallery.php`
  and `archive-cards.php` establish thumbnail-led gallery cards; and
  `legacy/public/app/views/pieces/show.php` renders `stage → one Embed copy
  action → Prompt/context → Versions`.
- Current React source, read-only: `apps/web/src/main.tsx` emits the generic
  fallback around lines 3674–3682; `GalleryThumbnail` and the portfolio card
  branches cover the observed thumbnail behavior; `SurfaceActions` around
  lines 617–626 emits both embed controls and mounts Versions before the
  piece-context sibling.

### Complete issue manifest

| Order | Issue | Goal / single entry point | Classification | Depends on | Routing | Status / next action |
|---:|---|---|---|---|---|---|
| 1 | [#83](https://github.com/cfornesa/augment-humankind-react-node/issues/83) | Restore PHP-like home shell at anonymous `/`: one usable rightmost account affordance and no generic Site-content catch-all. | implementation-defect | none | Stage 2a mechanical: existing React composition/CSS and session-state consumption only. | DONE; implemented in `08166be`, QA PASS 2026-09-09, issue closed. |
| 2 | [#84](https://github.com/cfornesa/augment-humankind-react-node/issues/84) | Restore thumbnail-led, token-styled card presentation on `/portfolio`. | implementation-defect | none | Stage 2a mechanical: existing React card rendering/CSS only. | DONE; implemented in `e500639`, QA PASS 2026-09-09, issue closed. |
| 3 | [#85](https://github.com/cfornesa/augment-humankind-react-node/issues/85) | Restore ordinary `/pieces/:id` stage/action/context/version order and one functional Embed copy action. | implementation-defect | none | Stage 2a mechanical: React composition/button de-duplication/CSS using existing APIs. | DONE; implemented in `0f9c217`, QA-returned regression fixed in `6cac8c7`, QA PASS 2026-09-09, issue closed. |

### Duplicate and historical-coverage report

| Current corrective scope | Prior issue(s) checked | Decision |
|---|---|---|
| Home shell/account | closed [#77](https://github.com/cfornesa/augment-humankind-react-node/issues/77), [#66](https://github.com/cfornesa/augment-humankind-react-node/issues/66) | Not a reopen. #77 closed on its then-scoped authenticated/anonymous session behavior; the current owner report is a fresh visual/layout and generic-home-fallback failure. #83 preserves the historical closure. |
| Portfolio thumbnails/links | closed [#72](https://github.com/cfornesa/augment-humankind-react-node/issues/72), [#66](https://github.com/cfornesa/augment-humankind-react-node/issues/66) | Not a reopen. #72 closed on earlier geometry preservation; the current generic placeholder presentation and link-token defect are separately observable `/portfolio` regressions. #84 preserves prior evidence. |
| Ordinary piece actions/order | closed [#74](https://github.com/cfornesa/augment-humankind-react-node/issues/74), [#75](https://github.com/cfornesa/augment-humankind-react-node/issues/75) | Not a reopen. #74 closed on runtime bootstrap; #75 on isolated routes. The live ordinary route still contradicts PHP on action duplication and ordering, so #85 is new and scoped to `/pieces/:id`. |

No open issue existed before this pass (`gh issue list --state open` returned
none). Authenticated GitHub access created #83–#85 and the URLs were reconciled
into `_docs/tasks.md`. No source or product-test file was changed during this
distillation phase.

### Dependencies, memory, and verification boundaries

- The three issues are independent; dependency order is chosen by user impact:
  #85 first because it preserves a core artwork-detail workflow, then #84,
  then #83. This is the backlog selection order, not implementation work.
- Linked durable context already exists: `legacy-product-contracts.md`,
  `accessibility-and-browser-evidence.md`, `media-and-runtime-lifecycle.md`,
  and `public-detail-loading-boundary.md`. No new memory topic is warranted:
  the findings are bounded implementation work, not a newly durable platform
  constraint.
- The only unresolved verification boundary is the need for fixed rendered
  PHP/React desktop and mobile screenshots and an approved fixture or safe
  existing record for thumbnail-missing and multi-version piece states. This
  is evidence still to collect, not an infrastructure defect. Each issue names
  the exact route, viewport, interaction, and evidence required.

### Blocker triage and follow-up report

| Item | Class | Follow-up decision | Owner / next action |
|---|---|---|---|
| Closed issues cannot be edited as current work | non-actionable historical constraint | Created #83–#85 rather than reopening #66/#72/#74/#75/#77. | Orchestrator preserves closed history; PM works the new contract. |
| Screenshot-level PHP comparison for the new fixes | verification-boundary | Covered inside each issue; no infrastructure issue because browser/PHP evidence is available. | QA captures 1440×900 and 375×812 renders after implementation. |
| Thumbnail-missing state | verification-boundary | Covered by #84; no data/migration follow-up because the implementation can use a safe existing record or isolated fixture. | PM specifies the record/fixture before engineering. |

### Closure record — 2026-09-09

All three issues completed the full stage 2a → QA → reconciliation lifecycle
and are closed:

- **#83** — implemented `08166be`; QA PASS with 1440×900/375×812 rendered
  evidence against a disposable local parity-snapshot database; two owner-
  directed adaptations (hero retention, single Sign-in choice in place of
  PHP's Log in/Create account pair) accepted and recorded in
  `.agents/memory/user-directed-parity-adaptations.md`.
- **#84** — implemented `e500639`; QA PASS with rendered/computed-style
  evidence (uniform 384×288 thumbnail geometry across all four sections,
  token-styled links in rest/hover/focus-visible/visited). One non-blocking
  test-robustness note (an over-permissive `:visited` regex) left for backlog
  awareness, not a code defect.
- **#85** — implemented `0f9c217`; first QA pass returned `FAIL`: the diff
  inverted an unrelated `isolatedRoute` guard, causing a "View piece details"
  link to wrongly appear on the isolated `/embed/` and `/immersive/` routes'
  runtime-failure fallback — out of scope for this issue and contrary to
  `.agents/memory/user-directed-parity-adaptations.md`. The accompanying test
  was retargeted to assert the regression as correct, caught by the QA
  adversarial test audit. Fixed in `6cac8c7` (2-line revert of the guard and
  its test); re-verified live on all three affected routes; QA PASS.
  Two non-blocking discoveries remain open as separate, unimplemented backlog
  items: the ordinary-route runtime-failure fallback copy ("Try the detail
  page") self-references the page it's already on, and `PortfolioView`
  retains a second, genuinely unreachable `pieceRoute` branch (dead code, no
  behavior change).

No new GitHub issue was required for either non-blocking discovery above at
distillation time; they are recorded here and in `_docs/tasks.md` for a future
PM grooming pass rather than filed immediately, since neither blocks
production readiness or represents a durable platform constraint.

## Public art corrective manifest — 2026-09-10

**Distillation provenance:** backlog definition run by Codex GPT-5 in this
session; this is an explicit routing substitution from the named external
roster, not attributed to an unavailable service. No implementation, review,
or QA stage ran during this pass.

### Complete issue manifest

| Order | Issue | Single entry point / goal | Class | Depends on | Routing | Status / exact next action |
|---:|---|---|---|---|---|---|
| 1 | [#90](https://github.com/cfornesa/augment-humankind-react-node/issues/90) | `/immersive/collections/painful-growth-mistral-vibe`: preserve successful platform collection rendering when optional/shared reads fail; retain native 404 fallback. | implementation-defect | none | Stage 2b complex: async primary/optional error-boundary separation. | PROPOSED; PM grooms request matrix, then engineer uses focused mocked-request tests and desktop/mobile browser evidence. |
| 2 | [#88](https://github.com/cfornesa/augment-humankind-react-node/issues/88) | Public art Share overlay and exactly one Embed entry point on piece, platform/native collection, and exhibit routes. | implementation-defect | none | Stage 2a mechanical: shared React composition/CSS/browser APIs. | PROPOSED; PM cites PHP post overlay and fixes route matrix before engineer handoff. |
| 3 | [#87](https://github.com/cfornesa/augment-humankind-react-node/issues/87) | `/portfolio`: correct visible title/link hierarchy and `Before AI` safe child-exhibit thumbnail fallback. | implementation-defect | approved bounded public-data projection | Stage 2b complex: data/API projection plus UI consumption. | PROPOSED; PM decides smallest public payload and documents API implication before engineering. |
| 4 | [#89](https://github.com/cfornesa/augment-humankind-react-node/issues/89) | Detail surfaces preserve safe formatted headings and authored links. | implementation-defect | approved external-link policy if current contract expands | Stage 2a mechanical after decision: sanitizer/rendering/tests. | PROPOSED; PM identifies PHP source/fixtures and escalates policy decision if external links must be retained. |

### Duplicate and already-covered-work report

| New report | Historical issue checked | Disposition |
|---|---|---|
| `Before AI` lacks a real card image; card headings/links look wrong | closed #84 | New #87. #84 proved placeholder geometry/tokens, not this list-data fallback or current rendered owner rejection. |
| `Copy embed`, cancelled Share text, and missing share overlay | closed #85 | New #88. #85’s no-Share decision is superseded by the owner; preserve it as closed history. |
| Unformatted public links/headings | closed #84/#85 | New #89. Neither scoped safe rich-content rendering across public detail surfaces. |
| Painful-growth immersive generic error | closed #76 | New #90. #76 fixed native endpoint fallback; it did not test optional-request isolation. |

### Blocker triage and verification boundaries

| Item | Classification | Follow-up decision | Owner/context/next action |
|---|---|---|---|
| Owner screenshot’s immersive error is not currently reproducible | verification boundary plus implementation-defect | #90 created because the source retains a reproducible fail-all boundary. | PM defines a mocked optional-request failure; QA uses 1440×900 and 375×812 rendered evidence. |
| `Before AI` has null thumbnail fields | implementation-defect, not a data write request | #87 created. | PM decides the minimal safe list projection; no production mutation. |
| External authored links are currently stripped by same-origin sanitizer | decision boundary | #89 created. | Owner must approve any external-link policy expansion before implementation. |
| Browser-native Web Share cancellation | implementation-defect | #88 created. | Overlay is the required deterministic user path; native cancellation must be silent. |

Existing durable memory already covers the reusable constraints:
`public-detail-loading-boundary.md`, `user-directed-parity-adaptations.md`,
`accessibility-and-browser-evidence.md`, and `parity-completeness-boundary.md`.
No new memory topic is warranted: these are bounded current defects rather
than a new durable platform lesson.

## Backlog-session open-issue reconciliation — 2026-09-10

The authenticated GitHub connector reports exactly three open issues for this
repository: #87, #88, and #89. #90, listed in the preceding corrective
manifest, is already closed remotely with state reason `completed`; it remains
historical evidence and is excluded from this session's implementation queue.

### Ordered manifest

| Order | Issue | Dependencies | Routing | Terminal plan |
|---:|---|---|---|---|
| 1 | [#88](https://github.com/cfornesa/augment-humankind-react-node/issues/88) | none | Stage 2a mechanical | Process through PM, implementation, independent QA, reconciliation, and close or classify the exact blocker. |
| 2 | [#87](https://github.com/cfornesa/augment-humankind-react-node/issues/87) | Owner approval and `docs/api.md` update for a bounded public list payload, if required | Stage 2b complex | Dependency-blocked until the public-contract decision is explicit; keep open with owner and next action. |
| 3 | [#89](https://github.com/cfornesa/augment-humankind-react-node/issues/89) | Approved external-link sanitization/rel policy if the contract expands | Stage 2a mechanical after policy decision | Dependency-blocked until the security/public-behavior decision is explicit; keep open with owner and next action. |

### Duplicate and blocker disposition

- #88 is not a duplicate of closed #85 because the owner-directed Share
  overlay contract supersedes the earlier ordinary-piece Share omission while
  preserving #85 as immutable history.
- #87 is not a duplicate of closed #84; the new work is a live child-thumbnail
  data projection plus current card-heading evidence.
- #89 is not covered by #84 or #85; it owns formatted detail content and safe
  authored-link behavior across distinct public surfaces.
- No new issue or memory topic is warranted by this reconciliation. The
  existing memory topics named in the corrective manifest cover the relevant
  accessibility, security, public-detail, and parity boundaries.

The next issue is #88. No engineering stage starts for #87 or #89 until the
named decision gates are resolved and their issue contracts are updated.

## Backlog-session transaction ledger — 2026-09-10

| Issue | State | Commit | Focused checks | Full checks | QA | Evidence boundary | GitHub status / next action |
|---|---|---|---|---|---|---|---|
| #88 | GROOMED → ENGINEERING → QA → RECONCILIATION → **CLOSED** | `184b9c5`, `441e3a3`, `d41229a` | Focused web tests pass | `npm run check` passes | Active Chrome verified Share/Embed matrix at exact 1440×900 and 375×812 | Four routes; Copy link, Escape, Embed targets, native-collection unavailable state; no app-origin functional failure | CLOSED; remote completed state verified |
| #87 | GROOMED → PM APPROVED → ENGINEERING → QA → RECONCILIATION → **CLOSED** | `d574580` | API projection test and web suite pass | `npm run check` passes | Exact desktop/mobile Chrome checks show `Before AI` child thumbnail and semantic title/link | `/api/exhibit-collections` projects first active child thumbnail `/media/144`; no production write | CLOSED; remote completed state verified |
| #89 | GROOMED → PM APPROVED → ENGINEERING → QA → RECONCILIATION → **PASS** | `d574580`, `8cf5e1d` | Rich-content sanitizer/detail tests pass | `npm run check` passes (80 web tests) | Isolated disposable fixture rendered authored headings and links at exact 1440×900 and 375×812; external link had safe target/rel | Fixture was removed and disposable database restored; no shared/production write made | CLOSED; remote state verified completed |

### Stage provenance ledger

- #88 PM: Codex / GPT-5.6 Luna / Medium, substituted: yes for Codex GPT-5.6
  Sol / Medium. Implementation: current orchestrator / GPT-5 / effort not
  exposed, substituted: yes for Opencode Go / kimi-k3. QA: current
  orchestrator / GPT-5.6 Luna / Medium, substituted: yes for Claude Sonnet 5 /
  Medium. Stage 3 second opinion: not run.
- #87 and #89 PM triage: current orchestrator / GPT-5 / effort not exposed,
  substituted: yes; owner approvals were recorded in-session and in the issue
  comments. Engineering and QA were completed by the current orchestrator;
  stage 3 second opinion remains unavailable because the rostered model is not
  available.
- Stage 5 readiness gate (batch-level, covers #87/#88/#89): Claude Sonnet 5 /
  Medium effort, run 2026-09-10, substituted: no — Sonnet 5 is a co-equal
  rostered owner of this stage alongside Opus 5, per the corrected
  `DISPATCH.md`/`HANDOFF-CONTRACT.md` (the earlier "not run; Opus 5
  unavailable" note below reflected a documentation-drift false blocker, since
  fixed). Verdict: **READY WITH CAVEATS**. Full result in `_docs/tasks.md`
  under "Stage-5 readiness gate — corrected and run — 2026-09-10".

No new actionable follow-up issue was discovered. Existing memory topics remain
unchanged because no new durable constraint was established.

### Session-completion reconciliation — 2026-09-11

The final authenticated GitHub query reports zero open issues in this
repository. The manifest contains three processed issues (#87, #88, #89), all
with terminal `CLOSED` status, QA comments, committed changes, reconciled task
entries, and verified remote completed state. No new actionable follow-up was
discovered; no issue creation or authorization gap remains.

The backlog-session completion gate remains **INCOMPLETE** at the batch level:
the mandatory stage-5 production-readiness assessment was not run because the
rostered Claude Opus 5 service is unavailable, and the contract forbids
substituting another model. Local checks and approved-browser evidence are
complete; production/deployment readiness is therefore unassessed, not
claimed.

**Correction — 2026-09-10:** the above was a false blocker. `DISPATCH.md` and
`HANDOFF-CONTRACT.md` already roster Claude Opus 5 *or* Claude Sonnet 5 as
co-equal owners of stage 5 (consistent with the #83–#85 readiness pass
recorded in `docs/production-readiness-report.md`, which ran on Sonnet 5);
only some summary tables and skill-file prose had drifted to Opus-5-only
wording. That drift is fixed, and the gate was run as Claude Sonnet 5 at
Medium effort. Full result recorded in `_docs/tasks.md` under "Stage-5
readiness gate — corrected and run — 2026-09-10": **READY WITH CAVEATS**,
the only open item being 10 unpushed local commits (an operational step
requiring explicit user request, not a code or evidence gap).

The first post-session `npm run check` attempt encountered one transient
401 in the feature-flag health test. The named test passed in isolation, the
full API suite passed on rerun, and a subsequent full `npm run check` passed
end to end. It is recorded as a non-actionable test-run flake; no new issue
was created.

## Post-publish discovery — [#91](https://github.com/cfornesa/augment-humankind-react-node/issues/91) — 2026-09-10

**Distillation provenance:** discovered during post-publish live verification
by the current orchestrator (Claude Sonnet 5) after the user confirmed
republish of `259d9d0`; not a PM grooming pass.

| Order | Issue | Single entry point / goal | Class | Depends on | Routing | Status / exact next action |
|---:|---|---|---|---|---|---|
| — | [#91](https://github.com/cfornesa/augment-humankind-react-node/issues/91) | `/immersive/collections/{slug}` (and exhibit equivalent): restore the Three.js walk-through gallery the PHP source provides, replacing the current flat 2D carousel/stage. | capability-gap | none | Likely stage 2b complex (render budget, camera, sandboxed-artwork mounting). | PROPOSED; needs PM grooming to produce a bounded, criterion-ready acceptance matrix comparing `legacy/algorithms/ImmersiveGallery.md`'s pipeline against the current `RuntimeCollectionView`/`CollectionStage` before any implementation starts. |

### Duplicate check

No existing GitHub issue or task-map entry covers this. #76 (closed) restored
the collection/exhibit isolated-route's *data fetch* correctness (it queried
the wrong endpoint for native collections); it did not scope the wall-mounted
3D rendering itself. #88 (closed) only wired the Share/Embed UI to this
pre-existing route — the flat-carousel behavior predates it. #90 (closed)
addressed optional-request failure isolation on the same route, a distinct
concern from what the happy path renders.

## Post-publish discovery — [#92](https://github.com/cfornesa/augment-humankind-react-node/issues/92) — 2026-09-10

**Distillation provenance:** user-flagged during the same post-publish
verification pass; root-caused by the current orchestrator (Claude Sonnet 5)
against the PHP source.

| Order | Issue | Single entry point / goal | Class | Depends on | Routing | Status / exact next action |
|---:|---|---|---|---|---|---|
| — | [#92](https://github.com/cfornesa/augment-humankind-react-node/issues/92) | Authored rich-content links (e.g. `/portfolio/exhibit/the-emerging`'s "here" link) should inherit surrounding text color with underline as the link signal, matching `legacy/public/assets/styles.css:282-284`'s `a { color: currentColor; }`. | visual-parity-gap | none | Stage 2a mechanical (CSS-only). | PROPOSED; needs PM confirmation of scope (global `a` rule vs. `.rich-content a` only) and an accessibility check on rest/hover/focus-visible/visited states before implementation. |

### Duplicate check

Not covered by #84 (portfolio-card link tokens — a narrower, already-closed
surface) or #89 (rich-content link QA verified same-origin rendering and
cross-origin `target`/`rel` safety, not color). No existing base `a` color
rule exists anywhere in `apps/web/src/styles.css` to have regressed — this is
a pre-existing gap, not new breakage from #87/#88/#89.

## Groomed closure contracts — 2026-09-10

The two currently open issues were reconciled against GitHub, `_docs/tasks.md`,
the current worktree, and the legacy source. No duplicate issue or durable
memory topic was found.

| Order | Issue | Entry point / fixture | Finite acceptance boundary | Routing / status |
|---:|---|---|---|---|
| 1 | [#92](https://github.com/cfornesa/augment-humankind-react-node/issues/92) | `/portfolio/exhibit/the-emerging`; seeded authored rich-content link | `.rich-content a` uses currentColor in rest/visited/hover, keeps underline, exposes a visible focus-visible ring, and existing nav/button/card link tokens remain unchanged. Focused web test, then `npm run check`. | Stage 2a mechanical; first. Local browser/CI evidence, no production claim. |
| 2 | [#91](https://github.com/cfornesa/augment-humankind-react-node/issues/91) | `/immersive/collections/painful-growth-mistral-vibe?embed=1`, one native collection fixture, and one exhibit fixture | Isolated routes render an ordered wall layout with stable labels; desktop exposes three nearest live runtime slots and narrow viewport one; Arrow keys/click change selection without leaving the route; missing runtime/media has a visible fallback; no shell/footer/detail link. Sound, tilt, downloads, external CDN/module loading, and wholesale PHP toolbar parity are out of scope. Focused web tests plus fixed 1440x900/390x844 browser evidence, then `npm run check`. | Stage 2b complex; second. No new dependency authorized. |

### Distillation gate

Issue #92 is independent and first. Issue #91 is complete enough to hand to
engineering and is intentionally bounded to existing runtime primitives. No
new vendor/dependency, public API, URL, or schema change is part of either
contract. Worktree was clean at discovery (`main` tracking `origin/main`).

## Backlog-session ledger — 2026-09-10

| Issue | State | Stage provenance | Commit / checks | QA / evidence boundary | Next action |
|---|---|---|---|---|---|
| #92 | CLOSED / completed | scoping Codex GPT-5.6 Sol / Medium (substituted: yes); implementation Opencode Go unavailable → Codex GPT-5.6 / substituted: yes; second opinion not run; QA Claude Sonnet 5 unavailable → Codex GPT-5.6 / substituted: yes | `bf88f55`; `npm run check` passed | `## QA: PASS`; local automation passed, production not claimed | none |
| #91 | CLOSED / completed | scoping Codex GPT-5.6 Sol / Medium (substituted: yes); implementation Ollama Cloud qwen3-coder:cloud unavailable → Codex GPT-5.6 / substituted: yes; second opinion not run; QA Claude Sonnet 5 unavailable → Codex GPT-5.6 / substituted: yes; readiness user-authorized GPT-5.6 Luna exception | `8130385`, `008cb72`; web 83/83 and `npm run check` passed; fixed browser evidence captured | `## QA: PASS` posted as comment 5629101635; all acceptance criteria checked; GitHub issue closed completed | none |

The batch has two completed issues and no open GitHub issues. No follow-up issue
was created. Stage 5 production-readiness is recorded below with the user's
explicitly authorized GPT-5.6 Luna exception because the mandatory Claude
Sonnet 5/Opus 5 roster was unavailable; no model substitution is credited.

### Session-completion report — 2026-09-10

Batch rollup: discovered 2; completed 2; blocked 0; dependency-blocked 0;
handed-off 0; missing terminal status 0. GitHub confirms no open issues.
#92 and #91 each have terminal GitHub status, issue-scoped commits, QA PASS
evidence, and reconciled task-map entries. `npm run check` and the fixed
1440x900/390x844 browser matrix pass for the requested batch. No follow-up
issue was created or silently omitted. The current checkout remains eight
commits ahead of `origin/main`; publication is the only release handoff and
was not requested.

Readiness result: PASS for the requested two-issue batch; OPEN FOLLOW-UP for
publication of the unpushed revision. The broader codebase has no open GitHub
issues, but the newest commits are not deployed evidence. Routing provenance
records all five stages for both issues, with unavailable roster substitutions
flagged, no second-opinion credit, and the readiness pass explicitly run under
the user's GPT-5.6 Luna exception rather than the unavailable Claude roster.

### Post-publish discovery manifest — 2026-09-11

Published smoke against `https://augmenthumankind.com` passed `/`, `/health`,
`/health/database`, `/api/site`, `/api/navigation`, and `/api/pages` with the
expected successful shapes. Browser inspection then identified two actionable
production defects. User authorization covered issue creation for this
distillation pass; no product code was changed.

| Issue | Goal / entry point | Evidence | Routing / next action |
|---|---|---|---|
| [#93](https://github.com/cfornesa/augment-humankind-react-node/issues/93) | Restore published runtime bootstrap for the platform immersive collection wall at `/immersive/collections/painful-growth-mistral-vibe?embed=1`. | P5 frame reports an `unsafe-eval` CSP violation while wall controls, labels, and still previews remain present. | `implementation-defect`, Stage 2b complex/security. Fix route-scoped CSP/bootstrap behavior; verify 1440x900 and 390x844 with console/network evidence. |
| [#94](https://github.com/cfornesa/augment-humankind-react-node/issues/94) | Restore the bundled Three.js helper graph at `/immersive/pieces/50?embed=1`. | Runtime reports failure importing `OrbitControls.js`; its `./utils/BufferGeometryUtils.js` dependency is absent from the served asset set. | `implementation-defect`, Stage 2b complex/runtime infrastructure. Add/serve the existing local helper graph without a new vendor; verify ordinary and immersive Three.js routes at both viewports. |

Duplicate/already-covered report: #93 is a new aggregate-route CSP defect,
not closed #91's wall composition or closed #74's ordinary piece-runtime
transaction. #94 is a new published Three.js asset-graph defect; #74's final
record explicitly did not independently verify Three.js, and #91 owns the
aggregate wall rather than the individual runtime. The new comment batch was
checked against closed #76, #87, #89, and #91; those issues remain immutable.

### Current comment-batch follow-ups

| Order | Issue / entry point | Evidence and finite scope | Routing / dependency |
|---|---|---|---|
| 1 | [#97](https://github.com/cfornesa/augment-humankind-react-node/issues/97) — `/immersive/exhibits/the-emerging` | Selected card shows `Preview unavailable.`. Require a safe, non-empty thumbnail/preview when usable public media exists, plus an accessible truthful fallback for missing media; verify 1440x900 and 390x844. | Stage 2b if media projection is needed, otherwise 2a; independent. |
| 2 | [#95](https://github.com/cfornesa/augment-humankind-react-node/issues/95) — `/portfolio/exhibit/the-emerging` | Fullscreen is click-only and the stage is not viewport-filling on initial load. Require a viewport-filling stage by default while retaining user-gesture browser fullscreen; verify responsive geometry and return behavior. | Stage 2a; independent of #97. |
| 3 | [#96](https://github.com/cfornesa/augment-humankind-react-node/issues/96) — `/portfolio/exhibit/the-emerging` | `h2#portfolio-heading` and `h3#comments-heading` compute as `rgb(37, 29, 48)` over a dark themed background and blend visually. Require WCAG 2.2 AA contrast and focused responsive/accessibility evidence. | Stage 2a; independent of #95/#97. |

These are discovery-only definitions. No production data, legacy source,
product source, or product tests were changed. Broader open follow-ups #93 and
#94 retain their prior queue position.

### Additional owner confirmation — 2026-09-11

The home-page browser comment confirms #101: the large hero belongs only on
`/` and must not distract from non-home content. No new issue was created.

The complete-collection download/export concern is a dependency decision, not
a new issue: it remains deferred behind #105 and prerequisites #93/#94, with
closed #32 retained as historical export parity.

The `/blog/categories` finding is covered by #99’s expanded representative
route list and category-card contrast criteria. No duplicate issue was created.
## Rescoped four-issue batch — 2026-09-12

After syncing `main` with `origin/main`, the owner required the four remaining
runtime/gallery issues to be scoped against the PHP source-of-truth. GitHub
issue bodies were updated for #94, #97, #102, and #105 with one fixture per
issue, finite criteria, exact commands, fixed viewport evidence, dependencies,
and explicit out-of-scope boundaries.

The key correction is that #94 is not merely a missing-file issue: the React
runtime loads ES modules from an opaque `sandbox="allow-scripts"` frame, so the
complete local graph and static-asset response policy must be compatible with
opaque-origin module loading while retaining the sandbox. The PHP reference
gallery (`mountExhibitWall`) creates a slot for every item and progressively
activates runtimes; #105 now owns that immersive wall behavior, while #102 owns
the normal collection-detail slideshow/stage. #97 now follows the PHP
`previewImage()` precedence and forbids extracting external URLs from rich text.

Dependency order: #94 → #102 → #105; #97 is independent but must be resolved
before readiness. All four are groomed and ready for sequential backlog-session
processing. No product source or test changes were made during scoping.
## Current open backlog manifest — 2026-09-24

The authoritative GitHub issue list currently contains eight open issues in
this repository: #115 through #122. The older zero-open sections in this file
are historical records and are not the current backlog. GitHub issue bodies
were re-read in Chrome and reconciled with `_docs/tasks.md`.

| Order | Issue | Closure-sized scope | Dependencies | Routing | Blocker / next action |
|---:|---|---|---|---|---|
| 1 | [#116](https://github.com/cfornesa/augment-humankind-react-node/issues/116) | Publish and live-verify the already-implemented #107–#114 batch | closed #107–#114 | verification-only | run smoke + live Chrome matrix; owner-gated publication is currently evidenced |
| 2 | [#115](https://github.com/cfornesa/augment-humankind-react-node/issues/115) | Real-camera hand pose delta, lost-hand state, and reset on regular/immersive A-Frame | closed #108/#109 | stage 4; 2b only on defect | owner must physically move hand; otherwise verification-boundary |
| 3 | [#122](https://github.com/cfornesa/augment-humankind-react-node/issues/122) | Explicit engine association, legacy inference/backfill contract, resolved export/runtime selection | none | stage 2b complex | schema/API/export implementation and `npm run check` |
| 4 | [#120](https://github.com/cfornesa/augment-humankind-react-node/issues/120) | Regular per-engine button/capability matrix and icon toolbar | #122 | stage 2a mechanical | finite matrix plus 1440×900/375×812 Chrome evidence |
| 5 | [#121](https://github.com/cfornesa/augment-humankind-react-node/issues/121) | Immersive/embed per-engine toolbar, framing, arrow/drag navigation, reset | #120 | stage 2a; escalate for runtime framing | fixed viewport screenshots and `npm run check` |
| 6 | [#117](https://github.com/cfornesa/augment-humankind-react-node/issues/117) | Full/Non-Camera ZIP icon-only toolbar and desktop labels | #120 | stage 2b complex | archive runtime tests and extracted ZIP screenshots |
| 7 | [#118](https://github.com/cfornesa/augment-humankind-react-node/issues/118) | ZIP Guide dialog, keyboard focus return, and reset without steering | #117 | stage 2b complex | archive behavior tests and screenshots |
| 8 | [#119](https://github.com/cfornesa/augment-humankind-react-node/issues/119) | Session-only C2 drawing/eraser/history across regular, immersive, and ZIP | #117 | stage 2b complex | runtime bridge, stroke-history tests, and screenshots |

Duplicate report: no existing open task-map entry covers #115–#122; closed
#107–#114 remain historical child transactions. #116 is a release-evidence
issue, not a request to re-engineer its closed children. No new issue or
memory topic is required by this reconciliation. The live smoke boundary for
#116 is currently healthy; #115 remains a user-camera verification boundary.

Routing baseline for this session: scoping/distillation is the current
orchestrator (`Codex / GPT-5.6 Luna / Medium`); Opencode Go, Ollama Cloud,
Mistral Vibe, and Claude are not callable in this session, so any stand-in
stage must be explicitly recorded as a substitution. Stage 3 is `not run`
unless an independent family becomes available. Stage 5 must run on Claude
Sonnet 5 or Opus 5 and cannot be silently substituted.

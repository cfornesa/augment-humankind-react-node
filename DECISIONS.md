# DECISIONS.md

## 2026-09-07 — Native-port workflow skills replace the temporary stage wrappers

- The workflow shape from `ai-dev-tools-zoomcamp-1` is now canonical here,
  adapted to this repository rather than copied with its Django-era paths.
  `_docs/process.md`, `_docs/tasks.md`, `_docs/task-template.md`, and the three
  `_docs/team/` role guides remain authoritative.
- The temporary `stage-*` skills and top-level `handoff-contract` skill are
  replaced by `issue-scoping`, `implementation-mechanical`,
  `implementation-complex`, `second-opinion-review`, `qa-self-review`, and the
  shared `.agents/skills/_shared/HANDOFF-CONTRACT.md`. The established
  `task-distillation`, `backlog-session`, `production-readiness`, and
  `session-completion` skills retain their invocation paths and use the sibling
  repository's fuller workflow structure with local adaptations.
- `.agents/memory/MEMORY.md` is the sole authoritative durable-memory index.
  The stale `.claude/memory/MEMORY.md` copy was removed, no root-level
  `MEMORY.md` existed, and active orchestrator/process/skill references now use
  the authoritative path explicitly.
- `issue-scoping` accepts brief context directly and runs a focused
  `task-distillation` pass when no groomed item exists. `DISPATCH.md` replaces
  the large `per-service-kickoff-prompts.md` and acts only as the routing index;
  users invoke the named skill with the relevant service/model and their brief
  context.
- Claude Sonnet 5 at Medium effort, Codex GPT-5.6 Luna at Medium reasoning,
  Antigravity Gemini 3.8 Flash, and Antigravity's Sonnet implementation are
  co-equal rostered owners for backlog definition and loop orchestration.
  Antigravity effort is not inferred. Issue scoping remains rostered to Codex
  GPT-5.6 Sol at Medium.
- Alternatives considered before approval: consolidate every role into four
  large orchestration skills, or retain deprecated `stage-*` forwarding
  aliases. The owner selected the native port with canonical skill names and
  no compatibility wrappers.

## 2026-09-07 — Backlog skills split into per-stage skills for the multi-service roster

- The four backlog skills assumed one agent ran every loop stage. With the
  roster in `LOOP-AGENTS.md` Section 2 active (Codex scoping, Opencode Go and
  Ollama Cloud implementing, Mistral Vibe reviewing, Claude Pro for QA and the
  readiness gate), stages are split into one skill each:
  `stage-issue-scoping`, `stage-implementation-mechanical`,
  `stage-implementation-complex`, `stage-second-opinion`, `stage-qa`, and
  `stage-readiness-gate`, over a shared `handoff-contract`.
- `backlog-session`, `task-distillation`, `production-readiness`, and
  `session-completion` keep their names and invocation paths and become the
  orchestration layer that dispatches into the stage skills. Per AGENTS.md
  Section 9, no existing skill was deleted or renamed.
- Diffs are untrusted by default: any diff the verifying session did not write
  is re-derived against the acceptance criteria from scratch, and the producing
  service's self-review is treated as a claim rather than evidence. A missing or
  unverifiable provenance record blocks the issue. Alternatives considered and
  rejected: trusting each stage's self-review (faster, weaker), and promoting
  Mistral Vibe's second opinion to mandatory for all complex-logic diffs.
- `handoff-contract` records service and exact model per stage; an unrecorded
  substitution is a Rule 6 stop and a readiness blocker, not a documentation gap.
- Where the orchestrating session stands in for an unavailable rostered service,
  the pass must be labeled as a stand-in and the reduced verification
  independence stated rather than reported as cross-service verification.
- AGENTS.md Section 9's skills table was appended (user-approved, per Rule 11)
  with the stage and orchestration skills. `.claude/skills/` and
  `.agents/skills/` had drifted; `.agents/` was authoritative and all 17 skills
  are now identical mirrors. `.claude/skills/` had been gitignored, which is how
  the two halves of the required mirror drifted unnoticed; the owner removed
  that ignore rule so both copies are tracked.
- The readiness gate runs `Claude Opus 5` at `Low` effort or `Claude Sonnet 5`
  at `Medium` effort — the two are co-equal rostered owners of this stage, not
  a mandatory-model-with-a-fallback; using Sonnet 5 is not a substitution.
  This was corrected 2026-09-10 after a session repeatedly stalled the gate on
  Opus 5 unavailability even though `DISPATCH.md`'s own stage-5 detail section
  and `HANDOFF-CONTRACT.md` already named both models — only the summary table
  rows and skill-file prose had drifted to Opus-5-only language, which this
  entry and the linked files now match. What `LOOP-AGENTS.md` protects at this
  stage is the model *tier*, not a single named model or the effort level: the
  gate verifies that required gates ran and that their evidence supports the
  claim, which is a pass over existing artifacts rather than fresh reasoning.
  Raise effort for an unusually large merge; never drop below the frontier
  tier, and never route this stage to a non-Claude service or to Haiku.
- `per-service-kickoff-prompts.md` is the canonical dispatch wording, one
  section per stage, each naming its stage skill by path. Only Claude Code loads
  skills as skills; the other services are told to read the skill file. The file
  previously cited `LOOP-AGENTS.md` Section 4 for the roster, which is the
  Extension File Mapping in this repo — corrected to Section 2.

## 2026-08-30 — AI drafting remains review-first

- The artwork editor can request an opt-in provider draft and place the bounded
  result into an editable source field; saving remains an explicit admin action
  through the existing versioned MySQL write path.
- Provider-specific syndication retrieval/result persistence is prepared in the
  repository contract, but external transmission remains separately gated.

## 2026-08-30 — Immersive permissions are delegated, not automatic

- React immersive piece iframes now delegate fullscreen, camera, microphone,
  orientation, and autoplay capabilities while retaining the sandbox and CSP.
- Generated artwork remains responsible for requesting permissions after a
  visitor gesture; the host application does not open device streams itself.

## 2026-08-30 — Legacy aliases reuse adapted protected handlers

- The page bulk-trash, artwork regeneration, and platform OAuth callback legacy
  aliases now route through the same validated React/Node contracts, avoiding
  duplicate behavior while preserving the legacy URL surface.

## 2026-08-29 — Profile views render only safe existing image URLs

- The React public profile view now renders the profile image already returned
  by the existing profile API when it resolves to the current origin over
  HTTP(S).
- External or unsafe profile-image values remain omitted until the legacy
  unauthenticated `/api/profile-photos/:filename` delivery contract is
  explicitly approved and implemented. No new public endpoint was added.

## 2026-08-29 — Public artwork runtime parity uses opaque-origin rendering

- The legacy artwork runtime is part of full CMS parity, not a permanent
  deferral. Active piece detail now reads the selected current version's
  HTML/CSS/JavaScript and media metadata through
  `GET /api/art-pieces/{id}/render`.
- React renders the source in a sandboxed iframe with `allow-scripts` but no
  `allow-same-origin`, plus a restrictive CSP that blocks network connections,
  nested frames, forms, and arbitrary asset loading. Same-origin media paths
  are rewritten server-side to the approved `/media/{id}` delivery boundary.
- The existing complete ZIP download remains available. No production
  database write, deployment, or external provider call was introduced.

## 2026-09-22 — PHP-compatible piece camera runtime uses same-origin sandboxing

- For GitHub #107, the owner approved the PHP-compatible `sandbox="allow-scripts
  allow-same-origin"` boundary for the regular piece runtime because functional
  artwork rendering and camera parity take priority over preserving the former
  opaque-origin constraint.
- This is a scoped reversal for the PHP piece runtime, not a general relaxation:
  custom theme code and other untrusted runtime projections remain opaque and
  retain their existing restrictive boundary.
- Safeguards remain mandatory: restrictive CSP and no forms/popups/top
  navigation/nested frames; explicit `Permissions-Policy` camera/microphone
  grants only where needed; no secrets or parent session APIs in the frame;
  bounded server-validated artwork input; source-checked message handling;
  explicit user gesture for capture; and deterministic track cleanup on stop,
  denial, unmount, and repeated enable/disable.

## 2026-08-29 — Protected artwork version history added to local MVP

- The admin artwork editor now reads bounded version metadata, including draft
  attempts and notes, through `GET /api/admin/pieces/{id}/versions`.
- The route requires an administrator session, returns 422 for
  malformed IDs, 404 for missing active artwork, and never returns source code
  or binary media.

## 2026-08-29 — CSRF applies to admin state changes, not safe reads

- Protected admin GET endpoints require an authenticated administrator and the
  existing rate limit, but do not require a CSRF header.
- Protected state-changing admin requests continue to require the signed CSRF
  token. This allows the React admin screens to load metadata before obtaining
  a token while preserving the write boundary.

## 2026-08-29 — Local database integration verification renewed

- `local_augment` is the configured local rewrite database (MySQL 9.6.0).
- The disposable `local_augment_test` database was reset from it and the
  rollback-scoped blog, CMS, and media integration suites passed (4 tests).
- No production MySQL connection or write was used in this verification.

## 2026-08-29 — Admin page editor uses all-status reads

- The protected `GET /api/admin/pages` endpoint returns active published and
  draft pages with their bounded section metadata.
- Public `GET /api/pages` remains published-only; the React admin page editor
  now uses the protected endpoint so draft editing is functional locally.

- The admin response also carries status and `showInNav`; the editor preserves
  both values on subsequent saves.

## 2026-08-29 — Admin navigation reads include hidden items

- The protected `GET /api/admin/navigation` boundary uses the existing
  navigation table to expose visible and hidden items for local administration.
- Public navigation continues to return visible items only.

- The React editor exposes the existing CSRF-protected visibility toggle in
  addition to ordering; no new persistence model is introduced.

## 2026-08-29 — Normal dev command targets only local MySQL

- The root dev runner preserves `LOCAL_DB_*`, `SESSION_SECRET`,
  `DEV_AUTH_USER_ID`, and `CRON_SECRET` for the local API process.
- It strips `DB_*` and `REWRITE_DATABASE_URL`, preventing the copied PHP
  production target from being selected by plain `npm run dev`.
- This makes the normal command database-backed when the approved local values
  exist, while retaining a database-independent startup fallback otherwise.

## 2026-08-29 — Page metadata is editable in the local CMS

- The React page editor now preserves and edits the existing `meta_*` and
  `og_*` page columns through the established page write boundary.
- No new metadata schema or public route was introduced.

- The existing page description column is now editable from the same local
  React page form.

## 2026-08-29 — Local browser login surface

- `/login` uses the existing development-only login endpoint and redirects to
  the protected page editor on success.
- The route is not an OAuth or production login implementation and does not
  change production authentication behavior.

## 2026-08-29 — Local API port is configurable

- The root dev runner defaults to API port 3001 and accepts `API_PORT` for
  collision-free local smoke tests; the Vite proxy follows the selected port.

## 2026-08-29 — React media rendering is same-origin only

- Existing artwork and post image fields are rendered in the React views only
  when they resolve to the current origin over HTTP(S).
- External stored URLs are intentionally omitted until an explicit external
  data-loading and privacy decision is approved; the client does not create
  unapproved third-party requests.

## 2026-08-29 — Root development command verified

- `npm run dev` successfully launched both the Vite web server and Express API;
  `/` and `/health` responded locally, and the process tree shut down cleanly.
- The default runner did not load `DB_*` or `LOCAL_DB_*`, preserving the
  database-independent startup boundary.

## 2026-08-29 — Approved local native-media lifecycle implemented

- The user approved the local MVP contract for admin-protected media upload,
  confirmation, replacement, soft deletion, and permanent deletion using the
  existing `media_files` LONGBLOB schema.
- The rewrite implements raw-binary inspection with bounded MIME/size rules,
  CSRF and rate-limit checks, draft-first persistence, required confirmation
  alt text, and bounded JSON errors.
- The live database remains read-only for parity work. The actual imported
  privileged account uses the legacy `owner` role; that role is accepted only
  by the new native-media guard, not by the broader admin guard.

## 2026-08-29 — Public media delivery routes approved

- The user approved public `GET` delivery for `/media/:id`, `/image/:id`,
  `/api/media-assets/:id`, `/api/media/:filename`, and
  `/api/media/:filename/collections`.
- The rewrite implements these routes against the existing database-backed
  media blobs with ETags, image filtering, bounded video ranges, and metadata
  collection lookup. Upload, replacement, deletion, and media ownership
  mapping remain AH-09a work.

## 2026-08-29 — AH-03 local import completed after JSON object serialization fix

- The live read-only exporter was corrected to JSON-serialize object-valued
  columns, preserving `site_settings.settings_json` validity without changing
  the source schema or disabling its check constraint.
- The sanitized 41-table export was imported twice into the local rewrite
  database; exact key counts, aggregate media-byte hashes, and foreign-key
  orphan checks passed, and the disposable test database reset from it.

## 2026-08-29 — Local export tooling avoids unsupported constraint-session syntax

- The live export script no longer emits `SET SESSION check_constraint_checks`,
  because the local MySQL 9.6 target rejects that session variable.
- This is only a tooling compatibility correction; it does not remove or
  weaken any source check constraint. The `site_settings` import compatibility
  decision remains open under AH-03.

## 2026-08-29 — Rewrite discovery phase activated

- The rewrite is local-first and documentation-led. No implementation,
  deployment or database import is included in this phase; GitHub backlog
  publication and issue linkage are now required workflow steps.
- Full preservation means user-facing content and behavior; PHP internals may
  be redesigned in React/Node.
- The copied `.env` is treated as live production access and is forbidden for
  local writes/tests. Development and disposable test databases must be
  separate.
- MySQL is the end-to-end default candidate because it minimizes legacy
  translation and aligns with the intended Hostinger Cloud Startup target.
- Hostinger and architecture claims remain subject to account-specific hPanel
  verification and explicit architecture approval.
- The inherited Django/animation task map was replaced with `_docs/tasks.md`;
  the PM -> engineer -> QA workflow remains authoritative.

## 2026-08-29 — Hostinger deployment verification deferred

- The user confirmed that hPanel accepts environment variables and can create
  MySQL databases, but does not have capacity to provide a complete
  stack-specific deployment inventory.
- This is sufficient to continue local architecture planning. Complete
  Hostinger runtime, process, logs, restart, cron, and static React/API
  validation is deferred until deployment is actually considered.
- The copied PHP `.env` remains live-database access. It may be used only for
  the explicitly guarded, read-only parity inspection described below; it must
  not be reused for rewrite writes, tests, imports, or migrations. A separate
  MySQL development/test target is still required for those operations.

## 2026-08-29 — Production database backend request pending write scope

- The user requested that the rewrite use the existing PHP production MySQL
  credentials because the new application is intended to use the same exact
  database.
- This request does not yet define a safe operation scope: read-only access,
  scoped authenticated application writes, or full schema/migration access.
- The earlier blanket block on read-only inspection is superseded by the full
  parity decision below. Write access, schema changes, migrations, imports,
  and automated tests against production remain unauthorized until their
  specific scope and backup/blast-radius controls are explicit.

## 2026-08-29 — Full database parity requires live read-only reconciliation

- The user confirmed that the rewrite must support every database-backed
  function currently possible in the PHP application; no capability is to be
  omitted as a rewrite exception.
- The shared production MySQL database used by the PHP application is the authoritative source for
  schema, relationships, content, media, roles, provenance, and observed data
  needed for parity reconciliation.
- Read-only inspection of that database is authorized for reconciliation using
  the existing ignored credentials. Automated tests, fixtures, imports,
  migrations, schema changes, and destructive operations remain off the live
  target unless separately approved with a verified backup.
- AH-03 remains necessary for safe write/migration verification, but it no
  longer prevents read-only live-database inventory work.

## 2026-08-29 — Local stack approved

- The local MVP uses React with Vite and TypeScript in `apps/web/`.
- The local API uses Node.js with Express and TypeScript in `apps/api/`.
- MySQL remains the end-to-end database direction, accessed through `mysql2`;
  live read-only reconciliation is authorized; safe write/migration testing
  still requires an isolated test target.
- Server-side sessions, secure cookies, CSRF protection, and same-origin
  deployment are the intended security shape. Exact session storage and OAuth
  provider configuration remain later approval gates.
- Runtime validation uses Zod and baseline security headers use Helmet.
- Migrations are versioned SQL plus a project-owned runner for now; no ORM or
  migration package is introduced before schema review.
- Local integrations use deterministic doubles. Hostinger deployment,
  database import and public URL cutover remain deferred. GitHub issue
  publication is no longer deferred and requires valid repository access.

## 2026-08-29 — Agentic structure and adapted legacy context

The rewrite keeps the existing AGENTS.md, .agents/skills/, and _docs/ workflow
as its operating structure. AGENTS.md received only a repository-context block
and small path clarifications so the existing task/PM/engineer/QA lifecycle
continues to work while active implementation belongs in apps/web and apps/api.

Durable lessons from the former PHP/MySQL application are divided into linked
topic files under .agents/memory/. The old implementation remains in legacy/;
PHP, MySQL, Replit, Django, and provider-specific details are historical unless
separately reviewed as a product contract or migration requirement.

All future implementation sessions use the existing orchestrator workflow:
task selection and PM grooming, one engineer implementation pass, then QA
verification against the acceptance criteria. Every subagent reads the root
AGENTS.md, CONSTRAINTS.md, and the adapted .agents/memory/MEMORY.md index before
acting; legacy/ and unlinked memory topics are not active rewrite guidance.

## Open decisions

- Exact Hostinger plan capabilities and supported Node deployment model.
- Rewrite development/test database credentials and isolation details.
- Database schema, backups, encryption, migration contents, and operational
  access.
- Exact public art-piece payload boundary: whether generated HTML/CSS/JavaScript
  and prompt/model metadata are exposed through anonymous compatibility APIs or
  reserved for a protected/embed-specific boundary.
- Session storage details, OAuth provider configuration, API shape, and public
  URL migration strategy.

## Verification boundary

The local runtime direction is scaffolded and verified with typecheck, API
tests, a production web build, and a live local `npm run dev` smoke test. The
live PHP database is approved as a read-only parity source, and the user has
approved the initial public read API contract below. Write-test targets,
external providers, deployment, schema, OAuth configuration, and additional
public API contracts remain separate gates.

The user subsequently explicitly approved the next four anonymous read
contracts: `GET /api/posts`, `GET /api/posts/{id}`, `GET /api/categories`, and
`GET /api/categories/{slug}/posts`. These remain read-only and exclude
social-sharing/provenance internals.

## 2026-08-29 — Initial public read API and bounded parity scope approved

- The user explicitly approved implementing the legacy-compatible read
  endpoints `GET /api/site`, `GET /api/navigation`, and `GET /api/pages`.
- These endpoints may use the existing PHP database credentials and live
  database as their parity source, but this slice is limited to bounded
  `SELECT` queries and sanitized public response shapes.
- The user also authorized future creation of new content records for parity
  testing, including blog posts and pieces, provided those actions do not
  touch social-sharing or syndication behavior. Each mutating route still
  requires bounded validation and an explicit test boundary.

## 2026-08-29 — First React shell direction selected

- The user selected the Editorial direction for the first React shell.
- The shell will preserve the inherited field-guide/editorial character while
  using Console-level engineering discipline: explicit loading, empty, and
  error states; data-driven content; accessibility; and easy verification.
- The earlier provisional Console visual default is superseded. No new stable
  design taste is being added to `DESIGN.md`.

## 2026-08-29 — First canonical-route slice implemented

- The rewrite implements only deterministic legacy redirects whose targets are
  defined by the route declarations: `/feeds`, portfolio archive aliases,
  portfolio category aliases, and the exhibit API alias.
- Unknown API paths return bounded 404 JSON, while unknown public page paths
  render a bounded React not-found state.
- Database-backed slug-history redirects are not guessed; they remain part of
  migration/page-history work. No legacy route was removed.

## 2026-08-29 — Safe page-section representation for the local MVP

- Published `page_sections` are read from the live database through the
  approved pages endpoint and exposed to the React client as sanitized plain
  text in this initial MVP.
- Raw HTML is not injected into the client until a reviewed allowlist sanitizer
  and the rich-content compatibility contract are approved. This preserves
  safe local rendering while leaving formatted content parity open for the CMS
  implementation issue.

## 2026-08-29 — Category detail and feed read batch approved and implemented

- The user explicitly approved the next anonymous read contracts:
  `GET /api/categories/{slug}`, `GET /api/feeds`, `GET /api/feeds/atom`,
  `GET /api/feeds/json`, and `GET /api/feeds/mf2`.
- These endpoints are implemented as read-only, published-content surfaces
  backed by parameterized MySQL queries. Feed output is escaped or structured
  by format and omits social-sharing, import, and syndication internals.
- The implementation does not refresh feeds, invoke providers, write content,
  or alter the live database. Rich content parity, comments, search,
  scheduling, syndication, and remaining route coverage stay open.

## 2026-08-29 — Art-piece read and complete-export boundary clarified

- The user clarified that piece and collection downloads must preserve the
  complete artifact: HTML, CSS, JavaScript, and all related image, 3D, and
  other assets.
- Ordinary anonymous art-piece JSON remains a safe discovery surface and does
  not return generated source code, prompts, owner data, or model/vendor
  metadata. Complete source/assets are returned only through the dedicated
  download/export routes.
- The same boundary applies to collection discovery: anonymous responses may
  expose collection metadata and ordered item identifiers, while complete
  piece/collection source and asset bundles belong to the dedicated export
  implementation.

## 2026-08-29 — Read-only piece artifact assembly implemented

- A selected active piece version can now be assembled from the live schema
  into a deterministic ZIP using read-only queries only.
- The assembly includes source files and referenced `media_files` or
  `media_assets` bytes, rewrites recognized same-origin references to bounded
  local archive paths, and rejects missing referenced media rather than
  producing a silently incomplete export.
- Binary media URL policy remains a separate implementation boundary; the
  dedicated piece and collection download routes are now implemented.

## 2026-08-29 — React portfolio surfaces wired to safe read APIs

- The web client now conditionally loads art-piece and collection data only on
  portfolio, piece-detail, and collection-detail routes, preserving existing
  page/blog behavior if those APIs are unavailable.
- Portfolio views render safe metadata and complete-download links; they do
  not inject generated source or directly require the unresolved binary media
  URL policy.

## 2026-08-29 — Read-only collection artifact assembly implemented

- Active collection items can now be assembled into one deterministic archive,
  with each piece isolated under `pieces/{id}/` and standalone collection media
  under bounded `assets/` paths.
- The assembly remains read-only and fails closed for missing piece media; HTTP
  delivery and unsupported collection item types remain open.

## 2026-08-29 — Portfolio list compatibility aliases implemented

- The React client now serves the legacy `/pieces` and `/collections` list
  paths using the same bounded portfolio read APIs as the canonical portfolio
  views.
- A read-only live audit found 25 current collection items, all of type
  `art_piece`; the collection archive assembler therefore covers every item
  type currently present in the authoritative database. New item types require
  an explicit archive mapping before release claims can expand.

## 2026-08-29 — Bounded cross-content search implemented

- The rewrite now provides a read-only `/api/search` contract and React
  `/search` view covering published posts/pages and active pieces, exhibits,
  and collections.
- Query length, content type, and sort values are bounded before parameterized
  MySQL queries run. Relevance queries use the live FULLTEXT indexes when
  available and fall back to bounded LIKE recall; no write, indexing job, or
  publishing side effect occurs.

## 2026-08-29 — Public comment reads implemented

- Anonymous JSON reads now cover post, art-piece, exhibit, and exhibit-
  collection comments, excluding deleted rows and actor identity fields while
  preserving oldest-first ordering and the legacy list response shape.
- The React detail views render those comments accessibly. Comment creation,
  editing, and deletion remain separate authenticated write boundaries.

## 2026-08-29 — Complete published-post content read implemented

- `GET /api/posts/{id}/full` now returns the complete stored content for a
  published post while the summary API remains sanitized plain text.
- The React client does not inject this raw field into the DOM. Rich content
  rendering remains gated on a dedicated sanitizer and browser-security review.

## 2026-08-29 — Comment visibility follows legacy feature flags

- Public comment data remains available through the compatibility read APIs,
  but React only renders the comments panel when the post, piece, or
  collection `comments_enabled` flag is true, matching the legacy UI behavior.

## 2026-08-29 — Public profile read implemented

- The rewrite now exposes bounded public profile data through the profile
  route/API, including published authored posts, active owned-piece summaries,
  and public comment summaries.
- Email, role, provider identity, OAuth fields, session tokens, and other
  private account data are excluded. OAuth and session mutation remain a
  separate security boundary.

## 2026-08-29 — Legacy blog aliases preserve canonical URLs

- `/posts/{id}` now permanently redirects to `/blog/posts/{id}` and
  `/categories/{slug}` redirects to `/blog/category/{slug}` in both the API
  boundary and the Vite development server.
- The redirects are deterministic and do not remove or rewrite the canonical
  destinations.

## 2026-08-29 — Legacy feed aliases implemented

- `/feed.xml` and `/atom` serve the published Atom representation;
  `/feed.json` and `/jsonfeed` serve JSON Feed; and `/feeds/mf2` serves the
  published mf2 JSON representation.
- All aliases reuse the read-only feed builder and do not refresh feeds,
  publish posts, or call syndication providers.

## 2026-08-29 — Published page compatibility endpoint implemented

- `/api/p/{slug}` now returns the same published page metadata and sanitized
  section text as the page index, and `/p/{slug}` resolves that page in React.
- The client continues to avoid injecting raw stored HTML; rich page content
  rendering remains a separate sanitizer and browser-security decision.

## 2026-08-29 — Exhibit read surface implemented

- The rewrite now provides bounded anonymous reads for active exhibits through
  `/api/exhibits`, `/api/exhibits/{slug}`, and `/api/exhibits/{slug}/items`.
- Responses expose public exhibit metadata and ordered item metadata while
  excluding deleted records, private fields, raw embedded markup, and binary
  media payloads. Complete downloadable source and related assets remain in
  the dedicated artifact-export boundary.
- Local typecheck, 30 API tests, web build, discovery verification, and diff
  checks pass. A live read-only smoke test against the approved production
  database returned 200 for detail and item reads with three items and no
  private or raw-markup/blob exposure.

## 2026-08-29 — Legacy JSON export aliases implemented

- `/export.json` and `/export/json` now reuse the bounded published JSON Feed
  builder and return `application/feed+json` without database writes or
  provider calls.
- The aliases are documented in the API baseline and route matrix, with
  contract tests covering stable feed fields and URL shape.

## 2026-08-29 — Database-backed local authentication boundary implemented

- The API now supports database-backed session lookup, creation, revocation,
  secure cookie attributes, session inspection, logout, and signed CSRF token
  issuance using the existing `users` and `sessions` tables.
- `POST /api/auth/dev-login` is explicitly development-only and requires a
  configured `DEV_AUTH_USER_ID`; it is a deterministic local test double and
  is unavailable in production. OAuth, magic-link email delivery, rate
  limiting, and protected CMS mutations remain separate work.
- The session token is never returned in JSON or logs; only a one-way hash is
  persisted in the database. The auth fixture tests cover anonymous access,
  production hiding, cookie/session establishment, CSRF issuance, and logout
  revocation.

## 2026-08-29 — Authenticated comment mutations implemented

- The rewrite now supports comment creation for posts, art pieces, exhibits,
  and exhibit collections, plus owner-only edit and soft-delete routes.
- All mutations require an active session and signed CSRF token. Content is
  trimmed and bounded to 1–500 characters; the legacy honeypot field remains a
  silent success path without a write. Server-side ownership checks use the
  authenticated `author_user_id`, and deleted comments remain soft-deleted.
- Tests cover anonymous denial, CSRF denial, successful create/edit/delete,
  and wrong-owner denial. Moderation/admin controls and provider-backed login
  remain open.

## 2026-08-29 — Admin post mutations implemented

- The rewrite now supports admin-only post create, edit, and soft-delete API
  routes backed by the existing `posts` table.
- Title/content/status/scheduled-at fields are bounded and validated. Draft
  and scheduled records are persisted with their status but remain excluded
  from anonymous public reads. Content text is derived server-side for search
  and compatibility; category assignment, sections, and syndication are not
  silently invoked by this slice.
- Tests cover anonymous and non-admin denial, missing CSRF, invalid fields,
  draft creation, published update, and soft deletion. No live post mutation
  was executed.

## 2026-08-29 — CMS page mutations implemented

- The rewrite now supports admin page create, edit, and soft-delete routes.
- Slugs are normalized and reserved application paths are rejected. Renaming
  an existing page records a `page_slug_redirects` entry, and drafts remain
  excluded from public page reads.
- Deletion returns a bounded protected-page response for the system pages
  `home`, `about`, and `contact`. Sections, navigation synchronization,
  restore/hard-delete, and concurrency controls remain open; no live page
  mutation was executed.

## 2026-08-29 — CMS page-section mutations implemented

- Admin page-section create, edit, delete, and reorder routes now use bounded
  content/metadata and the existing `page_sections` schema.
- Required sections cannot be deleted, reorder updates are scoped to the
  parent page, and form-backed sections are accepted only with a valid numeric
  form reference shape. The forms CMS and navigation synchronization remain
  open; no live section mutation was executed.

## 2026-08-29 — Navigation management mutations implemented

- Admin navigation routes support external-item creation, HTTP(S)-only URLs,
  external label and target updates, visibility toggles, visible/hidden
  ordering, and external deletion. Both legacy `/admin/navigation/*` paths and
  `/api/admin/navigation/*` equivalents are accepted.
- Ordering payloads reject duplicate or invalid ids, and page/system items are
  protected from external-only mutations. Page-save synchronization remains
  open; no live navigation mutation was executed.

## 2026-08-29 — Provider-free artwork piece mutations implemented

- Admin piece create, metadata edit, and soft-delete routes now use the live
  schema shape without invoking AI or social-sharing providers. Optional
  HTML/CSS/JavaScript source creates an append-only version and updates the
  current-version pointer.
- Source fields are bounded and retained as provenance data; the API does not
  execute generated code. No live piece mutation was executed.

## 2026-08-29 — Provider-free artwork version lifecycle implemented

- Admin version create/edit/set-current/delete/fork routes now preserve the
  source-version lifecycle using the live schema shape, with session/CSRF
  protection and bounded source fields.
- Current versions cannot be deleted, draft attempts cannot become current or
  be deleted, and fork creates a new owned draft piece with a copied source
  version. AI/provider calls and social sharing remain outside this slice.
- Verification uses database doubles only; no live mutation was executed.

## 2026-08-29 — Scheduled publishing is secret-protected and provider-free

- `POST /api/cron/publish-posts` accepts only an explicitly configured
  `CRON_SECRET` through a dedicated header or Bearer authorization header.
- Due scheduled posts transition to published once, clear their schedule, and
  return their ids; the status predicate makes repeated runs idempotent.
- Feed ingestion and external syndication remain human-initiated. The local
  job does not invoke providers or claim provider success, and no live job run
  or database mutation was executed.

The job also records success and failure outcomes in the existing
`audit_log_events` table; if the audit write fails, the HTTP response remains a
failure rather than claiming the operation was durably recorded.

## 2026-08-29 — Local bounded rate limits before shared deployment storage

- Existing deterministic login, comment-write, and admin-write routes use an
  in-process limiter with conservative per-operation windows and HTTP 429
  responses carrying `Retry-After`.
- This is sufficient for local MVP abuse resistance and adds no dependency or
  schema change. A shared store is required before a multi-process deployment;
  Hostinger-specific operations remain deferred.

## 2026-08-29 — Repository safety scan added before publication

- `npm run safety:verify` checks Git-visible files without reading ignored
  environment files, rejects local database/dump/log artifacts, confirms the
  root `.env` is not tracked, and detects high-confidence private-key/provider
  key patterns without printing file contents.
- The scan is dependency-free and is now part of the local release checklist;
  it does not replace the later isolated-database, backup/restore, or Hostinger
  operations gates.

## 2026-08-29 — Clean npm run dev topology verified

- `npm run dev` starts the API on port 3001 and Vite on 5173 or the next free
  port, without automatically loading the copied `.env`.
- A clean environment smoke test returned API health with
  `database: not_configured` and served the web root successfully. Stale
  rewrite processes that had loaded `.env` were stopped before verification.

## 2026-08-29 — npm run dev requires explicit database opt-in

- The dev runner strips database, session, login, and cron-secret variables
  before spawning the API unless `REWRITE_DEV_DATABASE=YES` is present.
- This keeps ordinary local startup database-independent even when the parent
  shell has inherited PHP production credentials. Intentional rewrite-database
  use remains possible through an explicit opt-in and separately supplied
  environment values.

## 2026-08-29 — MySQL URL configuration is functional

- `REWRITE_DATABASE_URL` now parses validated `mysql://` and `mariadb://` URLs
  into the same connection configuration as the explicit DB_* variables.
- Invalid schemes, missing credentials/database names, and invalid ports fail
  clearly instead of reporting a configured but unusable database. Startup
  diagnostics continue to omit credentials.

## 2026-08-29 — npm run dev cleans up child process groups

- The combined dev runner starts Vite and the API in separate process groups
  and terminates those groups on shutdown, with a bounded force-kill fallback.
- This prevents orphaned database-capable API watchers and frontend servers
  after interrupted local sessions.

## 2026-08-29 — Category feed aliases approved and implemented

- The user explicitly approved eight anonymous category Atom/JSON feed routes:
  the two `/blog/category/{slug}` routes and six `/categories/{slug}` aliases.
- They reuse the bounded published-only feed builders, preserve escaped output,
  and return not-found/service-unavailable errors without writes. No feed
  ingestion or syndication is triggered by these reads.

## 2026-08-29 — Artifact downloads preserve source and referenced assets

- Piece exports include the complete HTML, CSS, and JavaScript source for the
  selected version plus referenced binary media, including image, audio, and
  3D assets.
- Same-origin media references are rewritten in all three source types to
  local archive paths; ordinary public read APIs still omit generated source.
- The export test now verifies mixed asset bytes and references. Unsupported
  collection item types and direct binary media URL policy remain open parity
  work.

## 2026-08-29 — Live source metadata audited read-only

- With explicit user approval, the guarded `db:inspect` command connected to
  the existing PHP production database using the copied environment
  configuration and issued only metadata and exact row-count queries.
- The source is MariaDB 11.8.8 with 49 tables, 590 columns, and 40
  foreign-key columns; key content/media counts are recorded in
  `docs/live-db-readonly-audit.md`.
- No source contents, credentials, media bytes, export, import, migration, or
  write was performed. An isolated rewrite-development and disposable test
  target remain required for all mutation and migration verification.

## 2026-08-29 — Live-backed public read smoke verified

- The API was run temporarily on a local port with the approved live
  configuration and returned successful responses for health, site, navigation,
  pages, posts, categories, artwork, exhibits, collections, Atom, and JSON
  Feed reads.
- Only GET requests were issued; the process was stopped afterward. No
  response contents, credentials, media bytes, or private source fields were
  recorded. Full route parity and all write/migration verification remain
  open.

## 2026-08-29 — Live-backed artifact downloads smoke verified

- A fresh API process assembled ZIP downloads from five real art pieces and
  four real collections in the live database; all returned HTTP 200 with the
  ZIP content type.
- The check reported only identifiers, status, content type, and byte size,
  and did not persist archive contents or call mutation routes.
- A prior bounded 503 result came from a stale temporary process; a fresh
  process resolved it and was stopped after verification.

## 2026-08-29 — Local MySQL target uses LOCAL_DB_* variables

- The preferred rewrite-development target is now a developer-owned local
  MySQL database configured with `LOCAL_DB_HOST`, `LOCAL_DB_NAME`,
  `LOCAL_DB_USER`, and `LOCAL_DB_PASS`; it takes port 3306 by default.
- The local target takes precedence over legacy `DB_*` variables, and partial
  local configuration fails closed. The default dev runner strips these
  variables unless `REWRITE_DEV_DATABASE=YES` is explicitly set.
- This provides an isolated development target without creating a Hostinger
  database. It does not by itself provide the separate disposable test target
  required for AH-03.

## 2026-08-29 — Live content profile confirms rich-content priority

- Read-only aggregates show 11 published HTML posts, 3 published HTML pages,
  4 post-section rows, and exhibit media containing both images and an iframe.
- The current plain-text API treatment is therefore a deliberate security
  boundary, not a claim of full content parity. Rich rendering requires an
  approved allowlist sanitizer, media policy, and visible browser verification
  before changing the public response or DOM behavior.

## 2026-08-29 — Local rewrite database populated from approved source

- Local rewrite database population used `LOCAL_DB_*` for the local target and
  `DB_*` only for an approved read-only source export. The local import excludes
  sessions, verification tokens, OAuth/platform credentials, AI vendor keys,
and syndication credentials; a disposable test/reset strategy remains open.

## 2026-08-29 — AH-03 import reopened after incomplete local copy

- The initial sanitized export contains 41 non-secret source tables, but the
  local MySQL import stopped at the legacy `site_settings.settings_json`
  `json_valid` check constraint, leaving 38 tables imported.
- AH-03 is therefore reopened until the local compatibility import preserves
  all non-secret tables and representative authentication/theme data without
  weakening the live production schema.
- Do not close AH-03 based only on representative content counts; require a
  successful import exit status and complete table-set verification.

## 2026-08-29 — Discovery verification accounts for approved rewrite routes

- The route matrix retains the 323-route legacy baseline and now includes
  exactly nine approved rewrite additions: public media implementation rows,
  admin comment API routes, and admin media lifecycle API routes.
- `scripts/verify-discovery-inventory.mjs` checks both the total count and the
  exact approved additions, so future unapproved route additions still fail
  discovery verification.

## 2026-08-29 — AH-03 isolated import and write verification resolved

- The earlier incomplete import was corrected; the sanitized source export was
  imported twice into the local rewrite database, and the disposable test
  target resets successfully.
- Media and blog transaction tests now pass against the disposable local
  target, including rollback of created, published, soft-deleted, and
  moderated fixture rows. The live PHP database remains read-only.

## 2026-08-29 — Populated local browser smoke is read-only

- The Vite shell was checked against the populated local rewrite database at
  `/`, `/blog`, and `/portfolio`; expected headings rendered and no browser
  console errors were observed during navigation.
- This is browser evidence for the current public read slice only. It does not
  establish rich HTML parity, admin form coverage, or production readiness.

## 2026-08-29 — Rich post rendering uses a same-origin allowlist

- Published post detail views now load the already-approved full-content read
  endpoint and sanitize stored HTML in the browser before rendering it.
- The allowlist removes executable elements, inline event/style attributes,
  unsafe protocols, and external resources while retaining semantic text and
  same-origin media. It is limited to public post reads; write validation and
  production security review remain separate gates.

## 2026-08-29 — Exhibit public views use approved media delivery

- The approved `/portfolio/exhibits` and `/portfolio/exhibit/:slug` views now
  consume existing exhibit read APIs.
- Image exhibit items render through the approved `/media/:id` route; non-image
  items remain labeled instead of being treated as executable embeds. Exhibit
  comments use the existing approved public comment read boundary.

## 2026-08-29 — Vite proxies approved binary media routes locally

- The Vite development server proxies `/media/*` and `/image/*` to the local
  Node API so approved exhibit and content media render during `npm run dev`.
- It also proxies only the existing `/pieces/:id/download` and
  `/collections/:slug/download` patterns, keeping archive downloads on the
  Node API rather than falling through to the React document.
- The proxy does not expose a new contract or add an external dependency; it
  keeps local development aligned with the same-origin API topology.

## 2026-08-29 — Platform collection details avoid an exhibit-only comment API

- Platform collection detail views now render their ordered art-piece items
  using the existing piece read data and safe thumbnail URLs.
- The client no longer requests `/api/exhibit-collections/{slug}/comments`
  for `/collections/{slug}` because that endpoint is scoped to exhibit
  collections; this prevents a valid platform collection from failing due to
  an unrelated 404 response.

## 2026-08-29 — System navigation preserves stored URLs without page slugs

- Navigation mapping now falls back to the stored navigation URL when a
  system item has no matching page slug, while still deriving the canonical
  page URL when a slug exists.
- This preserves configured `/portfolio` and `/blog` links in the local
  rewrite database and is covered by the public-read repository test.

## 2026-08-29 — CMS page editing is exposed as an authenticated local surface

- The React MVP exposes `/admin/pages` for authenticated administrators to
  create and edit page metadata, move pages to trash, and add/remove content
  sections through the already-approved CSRF-protected Node APIs.
- The surface is intentionally direct-address only, has no public navigation
  link, and reports authentication or service failures without exposing
  database details. Reordering, form-backed sections, media UI, and
  concurrency controls remain separate parity work.

## 2026-08-29 — Blog post editing is exposed as an authenticated local surface

- The React MVP exposes `/admin/posts` for authenticated administrators to
  create draft, published, or scheduled posts, edit published posts, and move
  published posts to trash through the existing CSRF-protected Node APIs.
- The protected list includes active drafts, published posts, and scheduled
  posts. The surface intentionally does not expose a public navigation link;
  category assignment and richer write-side content validation remain
separate parity work.

## 2026-08-29 — Platform collection administration stays database-first

- The protected React `/admin/platform-collections` editor now supports bounded
  create/edit, draft/active/archived status, grid metadata, iframe metadata,
  heterogeneous `art_piece`/`media_asset` assignment, reorder, and soft delete.
- Node synchronizes `platform_collection_items` and preserves the legacy
  `/admin/platform-collections` route semantics without contacting providers.
- Thumbnail capture and provider-backed generation remain separate integration
  work; no external service is contacted by this slice.

## 2026-08-29 — Public portfolio collections use separate legacy projections

- `/portfolio/exhibit-collections` now reads native `collections` joined to
  active ordered exhibits, while `/portfolio/platform-collections` continues to
  read migrated `platform_collections`.
- The shared `collection` comment resolver remains unchanged to avoid regressing
  existing platform-collection comments. Native collection POST comments now use
  a route-specific lookup against `collections`, while GET comments already use
  the corresponding native table projection.

## 2026-08-29 — Protected post listing is part of the approved CMS boundary

- The admin post editor requires an all-status list because public post reads
  intentionally exclude drafts and scheduled records.
- `GET /api/admin/posts` is protected by the existing admin session, CSRF, and
  rate-limit boundary, bounded to 100 active records, and registered as the
  tenth approved rewrite route addition in discovery verification.

## 2026-08-29 — Post category assignment is scoped to blog taxonomy

- The protected post editor replaces `post_categories` only after validating
  every selected ID against active `category_scope = 'blog'` records.
- Empty assignment is valid and clears the post's categories; portfolio
  taxonomy is not accepted by this boundary.

## 2026-08-29 — Media lifecycle is exposed as an authenticated local surface

- The React MVP exposes `/admin/media` for inspected raw-file uploads,
  required alt-text confirmation, safe image previews, and soft or permanent
  deletion through the approved `media_files` LONGBLOB lifecycle.
- The admin-only metadata list omits binary payloads and is bounded to 100
  active records. Replacement uses the same inspected draft-first lifecycle
  and requires fresh confirmation metadata; attaching media to
  page/post/piece content remains separate parity work.

## 2026-08-29 — Page writes synchronize page navigation

- Creating or updating a page with `showInNav` creates or updates its unique
  `navigation_items.page_id` row; hiding the page marks that row invisible.
- The synchronization uses the normalized page slug, configured navigation
  label, and page sort order, while system navigation items remain distinct.
  This preserves page-navigation parity without introducing a second public
  URL contract.

## 2026-08-29 — Page sections are editable and reorderable in the local UI

- `/admin/pages` now exposes heading/content editing and up/down ordering for
  existing sections through the approved section APIs.
- The UI does not bypass required-section protection; deletion and all
  authorization/CSRF checks remain server-side.

## 2026-08-29 — Form sections expose display-safe metadata only

- Active reusable forms and ordered fields are available through
  `GET /api/forms/:id`; recipient addresses, reCAPTCHA secrets, and provider
  credentials are never returned.
- Public page sections render bounded native controls. Newsletter submissions
  use the bounded duplicate-safe subscriber path; contact submission, richer
  field validation persistence, and admin form/field CRUD remain separate
  implementation work.

## 2026-08-29 — Form metadata management is an authenticated local MVP surface

- `/admin/forms` now lists, creates, and edits reusable form metadata through
  protected, CSRF-checked Node endpoints.
- Provider credentials, recipient addresses, and reCAPTCHA settings remain
  excluded from public responses. Admin-only recipient email configuration
  uses the existing `forms.recipient_email` column and validates email shape;
  SMTP/provider delivery remains a separate follow-up boundary.

## 2026-08-29 — Artwork versions preserve structured media references

- Version create/edit accepts bounded `{ mediaFileId, intentText, sortOrder }`
  references and stores them in the existing version-reference relation.
- Only active, ready media files are accepted; references are removed and
  replaced when the payload explicitly includes the media-reference list.

## 2026-08-29 — Artwork category assignment remains taxonomy-scoped

- The protected assignment operation replaces `art_piece_categories` rows only
  with active categories whose `category_scope` is `portfolio`.
- Blog taxonomy IDs are rejected, and an empty list intentionally clears the
  artwork assignments.

## 2026-08-29 — Artwork admin listing includes drafts

- `GET /api/admin/pieces` is protected, bounded to 100 active records, and
  includes draft artwork so future editing cannot depend on public active-only
  reads.
- The public artwork API remains published/active-only; no draft metadata is
  exposed anonymously.

## 2026-08-29 — Artwork editing is exposed through a local React surface

- `/admin/pieces` uses the protected all-status artwork list and existing
  create/edit/soft-delete APIs, including bounded HTML/CSS/JavaScript source
  fields and explicit draft/active status.
- The surface has no public navigation link and does not invoke AI providers;
  category assignment is loaded from the protected portfolio taxonomy API and
  persisted through the protected category-assignment operation.

## 2026-08-29 — Artwork editor uses approved media references

- The local editor loads protected media metadata and sends selected image,
  GLB, or GLTF IDs only with a source-version save.
- The server remains responsible for active/ready validation and stores no
  client-provided binary data through this picker.

## 2026-08-29 — Disposable MySQL owns CMS mutation verification

- `cms-database.integration.test.ts` runs form metadata/field lifecycle and
  artwork category-assignment checks against `local_augment_test` inside a
  transaction that is rolled back after each suite.
- This provides real-schema evidence without permitting the rewrite test
  runner to write to the live PHP production database.
## 2026-08-29 — Public page content preserves HTML with client-side sanitization

- The public page API keeps `content` as a plain-text compatibility projection
  and adds `contentHtml` containing the stored CMS section content.
- React renders `contentHtml` only through the existing allowlist sanitizer,
  which removes scripts, executable attributes, unsupported tags, and external
  resources. The protected admin editor round-trips the preserved HTML.
## 2026-08-29 — Category administration adapts the legacy scoped lifecycle

- Blog and portfolio category create, edit, soft-delete, and reorder behavior
  is carried into protected Node APIs and the React `/admin/categories` editor
  using the existing `categories` table and `category_scope` discriminator.
- Slugs are normalized and made unique within their scope; category assignment
  remains a separate operation, matching the legacy controller/model boundary.

## 2026-08-29 — Recycle-bin parity starts with reversible operations

- The legacy recycle-bin domains are exposed through protected listing and
  restore behavior in the Node API and React `/admin/trash` surface.
- Permanent purge and domain-wide empty remain unexposed until their exact
  destructive route scope receives explicit approval.

## 2026-08-29 — Feed-source parity starts with a provider-free read surface

- The protected `/admin/feed-sources` surface now reads configured legacy feed
  source metadata and fetch status in React/Node.
- Remote fetching, import approval, and syndication remain separate operations;
  this slice makes no network calls and does not require provider credentials.

The same boundary now includes protected feed-source create/edit configuration
through `/admin/feed-sources`; saving remains provider-free and validates only
the legacy configuration contract.

Pending-feed moderation now has a bounded `/admin/feed-imports` read/reject
surface. It does not fetch remote feeds or create posts; those side effects
remain separate.

The moderation surface now also approves pending items into draft posts while
preserving source feed, GUID, canonical URL, author, and content provenance.
This database-only operation does not fetch or syndicate content.

Page trash restoration is included in the same reversible recycle-bin contract,
matching the legacy `PagesController::restore` path; permanent page deletion
remains unexposed.

The protected `/admin/exhibits` React editor now reads all non-deleted legacy
exhibits, including draft status and media-item metadata, and supports bounded
create, edit, and reorder operations using the legacy exhibits columns. Exhibit
deletion, media-item mutation, and permanent deletion remain separate gates.

## 2026-08-29 — Native exhibit collections use the legacy assignment contract

- The protected React `/admin/exhibit-collections` editor now supports native
  collection create/edit, draft/active/archived status, bounded metadata,
  exhibit assignment ordering, reorder, and soft deletion.
- The Node API also serves the legacy `/admin/collections` compatibility aliases
  and synchronizes `collection_exhibits` using active, non-deleted exhibits.
- Permanent deletion, thumbnail capture, and richer media-picker behavior remain
  separate parity work.

## 2026-08-29 — Piece embeds reuse the sandboxed runtime projection

- `/embed/pieces/:id/data` exposes the active piece-version runtime source as
  bounded JSON, and `/embed/pieces/:id` plus `/immersive/pieces/:id` render it
  through the React client’s opaque-origin sandbox.
- The runtime grants scripts only and makes no provider calls; camera/audio
  controls and other immersive surfaces remain separate parity work.

## 2026-08-29 — Immersive platform collections reuse safe public projections

- `/immersive/collections/:slug` now renders the active platform collection and
  ordered piece/media references through the React immersive surface.
- The legacy `/immersive/exhibits/:slug` redirect is not changed until its
  public URL contract receives explicit approval; no redirect was inferred from
  implementation convenience.

## 2026-08-29 — Immersive images reject unsafe references at the client boundary

- `/immersive/images/:encodedRef` now decodes base64url references, rejects
  `javascript:`, `data:`, `vbscript:`, protocol-relative, and unsupported URLs,
  and renders bounded title/alt/caption/description metadata.
- The route is database-independent; managed-image metadata enrichment remains
  separate until its exact legacy access contract is adapted.

## 2026-08-30 — Profile photos and runtime assets preserve explicit legacy boundaries

- `/api/profile-photos/:filename` now streams only an exact active
  `profile_photo_assets` match with stored MIME and cache headers; missing and
  malformed filenames remain bounded errors.
- `/api/runtimes/:path` now redirects only the four runtime asset paths
  explicitly allowlisted by the legacy PHP compatibility controller. Unknown
  paths are rejected instead of becoming an arbitrary remote proxy.
- These adaptations preserve the legacy public behavior while keeping the
  React/Node boundary explicit; provider configuration and deployment remain
  separate work.

## 2026-08-30 — Blog discovery surfaces reuse the published-read boundary

- React now treats `/blog`, `/blog/posts/:id`, `/blog/categories`,
  `/blog/category/:slug`, and `/blog/feeds` as implemented public surfaces.
- The pages reuse the existing published-only Node projections and feed
  endpoints; no legacy HTML or feed-refresh side effect is required for the
  local rewrite surface.

## 2026-08-30 — Portfolio art-media uses an explicit category scope

- The existing category API preserves its default blog behavior and now accepts
  `scope=portfolio` for active portfolio taxonomy and piece projections.
- React portfolio art-media listing/detail views use that explicit projection;
  they do not reinterpret blog categories or alter portfolio collection data.

## 2026-08-30 — Site-identity settings aliases reuse the approved local contract

- `/admin/site-identity/settings` now maps to the protected JSON site-settings
  update boundary and requires the same session plus CSRF checks.
- `/admin/site-identity/navigation-order` stores a bounded validated key order
  in `site_settings.admin_nav_order_json`; theme generation, asset lifecycle,
  and public-copy editing remain separate parity work.

## 2026-08-30 — Feed moderation aliases remain local and CSRF-protected

- `/admin/feed-sources/approve` and `/admin/feed-sources/reject` now reuse the
  local pending-import operations with explicit admin-session and CSRF checks.
- Approval creates a local draft with source provenance; remote feed fetching and
  import ingestion remain separate operations.

## 2026-08-30 — Feature flags reuse the legacy settings JSON contract

- `/admin/features` and `/admin/features/save` now expose a protected React
  editor backed by `site_settings.settings_json`.
- Parent/child requirements are enforced on reads and writes, with missing flags
  defaulting enabled to preserve the legacy fail-open behavior.

## 2026-08-30 — Public-copy editing preserves the legacy settings JSON shape

- `/admin/public-copy` now exposes the existing `portfolio_copy` and
  `public_art_copy` objects through a protected React JSON editor and Node API.
- Saves replace only those two keys in `site_settings.settings_json`; unrelated
  settings remain untouched and no provider or schema migration is required.

## 2026-08-30 — Site-identity assets reuse inspected LONGBLOB storage

- Site-identity asset upload/list/delete now maps to the legacy `site_assets`
  table, using the existing binary inspection and admin CSRF boundary.
- The legacy media-asset delete entry point now maps to soft deletion, while
  site-asset deletion remains an explicitly scoped permanent operation.

## 2026-08-30 — Theme-code writes remain an explicit security checkpoint

- The legacy theme-code table and snapshot inventory are readable through the
  protected local API, but save/reset/revert writes were not added in this
  slice because they persist executable CSS, JavaScript, and HTML site-wide.
- Implementing those write operations requires focused approval for that exact
  persistent executable-code capability; AI generation remains separate.

## 2026-08-30 — AI profile and key legacy aliases reuse encrypted local CRUD

- Legacy profile and key entry points now map to the existing protected Node
  metadata and encrypted-key operations.
- The rewrite never returns stored key material or contacts providers during
  profile/key management.

## 2026-08-30 — Platform connection metadata and syndication records reuse local CRUD

- Legacy platform-connection and local syndication entry points now map to the
  existing protected Node/MySQL metadata operations.
- Provider OAuth authorization, token refresh, and publishing remain separate;
  these aliases perform no external network action.

## 2026-08-30 — OAuth application metadata and diagnostics reuse local boundaries

- Legacy OAuth-application edit and connection-diagnostics routes now map to
  protected local encrypted metadata operations.
- Client credentials remain encrypted and status-only diagnostics never contact
  providers; authorization callbacks and publishing remain separate.

## 2026-08-30 — Admin profile photos reuse inspected local media storage

- `/admin/user-profiles/:userId/photo` now uses the existing inspected image
  upload boundary and `profile_photo_assets` table, then updates the selected
  active user's image reference.
- The operation is admin/CSRF protected and provider-independent.

## 2026-08-30 — Legacy OAuth start reuses signed local state

- `/admin/platform-connections/auth/:provider/start` now maps to the existing
  signed OAuth authorization URL generator.
- The server does not contact the provider at this stage; callback exchange and
  token persistence remain separate integration work.

## 2026-08-30 — Piece status transitions reuse the local soft-delete boundary

- `/admin/pieces/:id/set-status` now supports the legacy `active`, `draft`, and
  `archived` transitions through a protected local mutation.
- The operation updates only non-deleted pieces and does not invoke AI,
  thumbnail, or provider integrations.

## 2026-08-30 — Legacy AI-profile library reuses local encrypted metadata

- `/admin/ai/profiles` now opens the existing protected AI-profile manager and
  reads status-only profile metadata.
- Stored key material remains encrypted and provider execution remains outside
  this local compatibility route.

## 2026-08-30 — Piece thumbnail capture reuses inspected media storage

- `/admin/pieces/:id/capture-thumbnail` accepts a bounded browser PNG payload,
  validates it through the existing media inspector, stores it in `media_files`,
  and updates the non-deleted piece thumbnail reference.
- The route is admin/CSRF protected and provider-independent.

## 2026-08-30 — Platform-collection thumbnail capture reuses inspected media storage

- `/admin/platform-collections/:id/capture-thumbnail` uses the same bounded
  browser PNG and LONGBLOB media lifecycle as piece capture, then links the
  image to a non-deleted platform collection.
- The route is admin/CSRF protected and provider-independent.

## 2026-08-30 — Legacy AI vendor preferences remain provider-independent

- `/admin/ai-settings/vendor` now persists the legacy profile-selection fields
  and theme default through the local users/settings tables.
- IDs are bounded and the route never reads or transmits encrypted key material
  or invokes an AI provider.

## 2026-08-30 — Generated piece save reuses the local version lifecycle

- `/admin/pieces/generate/save` now accepts bounded generated code and metadata,
  then persists it through the existing piece/version creation path.
- The route does not claim to generate code; AI generation, regeneration, and
  refinement remain separate provider integrations.

## 2026-08-30 — AI persona legacy aliases reuse local CRUD

- Legacy persona create/edit/delete entry points now map to the existing
  protected local persona API and React manager.
- Persona management remains provider-independent; no external request is made.

## 2026-08-30 — Accepted piece refinements reuse the version lifecycle

- `/admin/pieces/:id/refine-save` maps legacy snake_case or rewrite camelCase
  code fields into the existing append-only version creation path.
- This persists an already-produced refinement locally; provider refinement and
  draft-attempt generation remain separate integrations.

## 2026-08-30 — React artwork editor exposes thumbnail capture

- Existing-piece editing now provides a PNG file control that submits a
  browser-readable data URL to the protected thumbnail-capture route.
- The UI enforces the same 8 MB PNG boundary before upload and refreshes the
  editor after a successful capture.

## 2026-08-30 — Existing React admin entry points reconcile legacy GET routes

- User-profile settings/key creation and syndication creation paths already
  resolve to protected React management surfaces, so their matrix entries are
  recorded as implemented.
- This documents local UI routing only; provider execution and secret display
  remain separate boundaries.

## 2026-08-30 — React exposes legacy AI vendor preferences

- The AI settings surface now reads and saves the owner’s selected local
  profiles for piece generation, text improvement, alt text, and theme work.
- The panel changes configuration only; provider execution and credential
  exchange remain separate.

## 2026-08-30 — Legacy generation GET entry points resolve to React workspace

- `/admin/pieces/generate` and `/admin/pieces/generate/preview` now resolve to
  the protected React artwork/code workspace rather than an unmatched route.
- This supplies the local code preparation and save surface; provider
  generation and regeneration remain separate integrations.
## 2026-08-30 — Adapt starter-template administration locally

- The legacy `art_piece_starter_templates` table and
  `ArtPieceStarterTemplate` model provide the authoritative behavior blueprint.
- The rewrite now exposes bounded protected list/edit routes and a React
  starter-template manager. Updates preserve generation-mode default handling,
  apply CSRF and input bounds, and record a CMS audit event.
- This is local database functionality only; it makes no provider or Hostinger
  request.

## 2026-08-30 — Adapt scheduled feed refresh with a network safety boundary

- The legacy `CronController::refreshFeeds` behavior is now represented by
  `/api/cron/refresh-feeds` with the existing cron-secret boundary.
- Feed URLs are restricted to HTTP(S), credentials and nonstandard ports are
  rejected, DNS results resolving to private/link-local/loopback ranges are
  rejected, redirects are revalidated and capped, and response bodies are
  bounded.
- Feed items are inserted idempotently as pending imports; the job never
  publishes or syndicates imported content automatically.

## 2026-08-30 — Adapt ordered exhibit media items

- Exhibit saves now accept the legacy `exhibit_media_items` shape and replace
  the ordered set, preserving media kind, media/poster references, captions,
  alt text, content, and order.
- Referenced native media must be confirmed and active before association;
  item counts and field sizes are bounded at the API boundary.

## 2026-08-30 — Local runtime and repository safety verified

- `npm run dev:verify` successfully started Vite and the Node API with the
  configured local database target and returned healthy web/API endpoints.
- `npm run safety:verify` checked 743 files with no tracked environment file,
  prohibited file, or secret match. The dev process was intentionally stopped
  after the smoke check; no deployment occurred.

## 2026-08-30 — Adapt remote media import with a restricted fetch boundary

- The legacy `/admin/media/import` operation is now available to the local
  React/Node API as a JSON URL request and stages the inspected image as a
  draft `media_files` record.
- The fetch boundary rejects credentials and private/link-local addresses,
  does not follow redirects, caps the image at 8 MB, and validates detected
  bytes against the declared image content type before storage.

## 2026-08-30 — Complete the React published-post comment workflow

- The published post detail view now uses the existing authenticated
  `/api/posts/:id/comments` contract to provide a bounded comment form.
- The UI requests the signed CSRF token, sends same-origin credentials, maps
  authentication/validation/service errors to truthful status text, and adds
  the returned comment to the visible list only after a successful response.
- No API route or database schema changed; portfolio comment forms remain
  tracked as follow-up UI adaptation work.

## 2026-08-30 — Reconcile native collection comment reads in React

- Native exhibit-collection detail pages now request their existing public
  comments route, `/api/exhibit-collections/:slug/comments`, alongside the
  collection read.
- The change is read-only and preserves the existing empty/error behavior;
  authenticated portfolio comment creation remains separate work.

## 2026-08-30 — Implement the legacy Open Graph image route locally

- The approved `/og/posts/:id` contract now returns a published-only 1200x630
  PNG with `public, max-age=900` caching and bounded, XML-escaped post/site
  text.
- `sharp` is pinned as a local API dependency for deterministic SVG-to-PNG
  rasterization. The route makes no provider or remote image request and does
  not write to the database.

## 2026-08-30 — Connect manual feed ingestion to the existing safe importer

- The approved admin feed-source ingest route now reuses the existing
  SSRF-safe fetcher, bounded XML parser, idempotent pending-import writer, and
  source status/audit updates. Imported items remain pending drafts and are
  never auto-published.

## 2026-08-30 — Add read-only theme history inspection

- The protected React site-identity surface now reads the active theme code and
  permanent snapshot history from the existing MySQL tables.
- Site-wide executable CSS/JavaScript/HTML writes remain separately
  approval-gated; this slice performs no theme mutation.

## 2026-08-30 — Implement approved theme persistence and rollback

- Named theme upserts, stored-default resets, snapshot-before-save, and
  permanent snapshot reverts now use the existing `site_theme_code`,
  `site_theme_snapshots`, and `site_settings` tables through protected Node
  routes and React controls.
- Code fields are bounded by the local JSON request limit and explicit field
  limits. Draft AI attempts are not eligible for manual reversion, and no AI or
  external provider is called by these operations.

## 2026-08-30 — Adapt single feed-source deletion

- The rewrite now exposes the existing `/admin/feed-sources/:id/delete`
  operation with admin authentication, CSRF validation, a selected-record
  confirmation, and local database-double coverage.
- It permanently deletes only the requested `feed_sources` row, matching the
  legacy PHP model; no bulk deletion or live-database execution is included.

## 2026-08-30 — Preserve the immersive exhibit redirect

- The legacy `/immersive/exhibits/:slug` alias now returns a permanent 301 to
  `/immersive/collections/:slug`, with a slug allowlist and redirect helper
  coverage.

## 2026-08-30 — Adapt portfolio comment creation in React

- Piece, exhibit, and native exhibit-collection detail views now use the
  existing authenticated comment-create contracts.
- The shared UI preserves the server-side CSRF/session boundary and input
  bounds; migrated platform collections remain read-only because no legacy
  comment endpoint exists for that content type.
## 2026-08-30 — Approved feature slices implemented

- Theme save/reset/snapshot/revert, OAuth callback/account linking, opt-in AI
  provider execution, and bulk-trash routes are implemented against the
  existing MySQL-shaped repository contract.
- AI execution is disabled unless `AI_PROVIDER_ENDPOINT` and
  `AI_PROVIDER_API_KEY` are present; failures are surfaced as bounded errors.
- Platform publishing remains a separate provider-adapter slice because each
  platform has distinct credentials, payloads, and external failure semantics.

## 2026-08-30 — Superseding active API PostgreSQL decision

- This decision supersedes prior active-runtime MySQL/`mysql2`, `DB_*`,
  `LOCAL_DB_*`, and `REWRITE_DATABASE_URL` selection decisions. The active
  Node API accepts only PostgreSQL `DATABASE_URL` configuration and uses `pg`.
- A central compatibility adapter preserves the repository's existing
  mysql2-shaped query tuples and translates the known active dialect forms;
  this does not alter public API contracts.
- `mysql2` may remain only in legacy-source parity and archival tooling. Active
  migrations are PostgreSQL SQL and require explicit non-production
  confirmation; migrations refuse production execution.

## 2026-09-08 — Agent roster finalized (documentation-only pass)

- Roster finalized for augment-humankind-react-node — see LOOP-AGENTS.md Section 4 and GRAPH-AGENTS.md Section 5. BACKLOG.md registered as Case E extension file.

# Legacy-to-Rewrite Behavior Crosswalk

This crosswalk preserves user-facing content and behavior while allowing the
React/Node implementation to change internally.

| Domain | Disposition | Rewrite boundary | Acceptance evidence |
|---|---|---|---|
| Public shell, pages, navigation | Preserve | React rendering and Node APIs may replace PHP templates | Route matrix, canonical URLs, redirects, accessible browser checks |
| Site settings and themes | Preserve | Runtime configuration is database/env driven | Empty-database fallback and theme snapshots |
| Authentication, profiles, admin roles | Preserve | Session/auth implementation is undecided | Anonymous, authenticated, wrong-owner, and admin denial tests |
| CMS editing, drafts, system pages | Preserve | API and editor can be redesigned | Draft/version/protection tests and browser evidence |
| Media and profile photos | Preserve | Storage/delivery may be redesigned after LONGBLOB review | Fidelity, content inspection, authorization, bounded upload tests |
| Blog, categories, comments, feeds | Preserve | Node services replace PHP handlers | Publishing, feed, search, comment, and error-path tests |
| Scheduled publishing/feed refresh | Preserve | Host scheduler mechanism must be verified | Repeatable job test and hPanel capability evidence |
| Syndication | Preserve boundary | Remains human-initiated; provider adapter may change | Explicit action, provider failure, retry/audit evidence |
| Artwork, versions, exhibits, collections | Preserve | React presentation and Node persistence replace PHP internals | Ownership, ordering, version, export, and route tests |
| AI generation/refinement | Preserve boundary | Provider integrations and credentials require approval | Failure truthfulness, rate limits, audit, and provenance tests |
| Camera/audio/immersive behavior | Preserve boundary | Browser APIs and runtime libraries require architecture review | Permission, fallback, reduced-motion, and visible browser checks |
| Platform-only migration tooling | Retire from rewrite runtime | Keep only documented migration knowledge | No platform legacy env or admin surface in MVP |
| Inherited Django/animation task plan | Retire | Replaced by `_docs/tasks.md` | No actionable unrelated tasks remain |

“Redesign internally” is the default implementation treatment for preserved
behavior. Any change to a public URL, API contract, schema, OAuth provider, or
external service exits this crosswalk and requires a separate approval gate.

## Route and API handling rule

The 323 legacy route declarations are the compatibility baseline. Public
routes, redirects, feeds, media delivery, embeds, immersive surfaces, user
flows, admin actions, and cron endpoints must each receive a disposition and
acceptance test. A React route is not permission to change the public URL; a
Node API route is not permission to change the legacy response contract.

The initial core slice should prioritize the public shell and the read-only
site/page/navigation APIs. Authentication and write APIs follow only after
their authorization, CSRF, validation, and ownership contracts are reviewed.

## Explicit deferrals

Hostinger deployment, domain reuse/cutover, public GitHub publication, new
OAuth/provider configuration, and nonessential platform tooling are deferred
until the local secure MVP passes the release checklist.

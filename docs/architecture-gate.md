# Architecture Gate

The project owner approved Replit with PostgreSQL on 2026-09-01. This gate now
records the selected direction and remaining implementation decisions; it does
not require Hostinger evidence or deployment before local engineering.
Selected dependencies must still be recorded in `docs/dependencies.md` before
installation.

Use `docs/architecture-decision-brief.md` for the current evidence-based
candidate comparison and `docs/architecture-options.md` for the broader
topology gallery.

## Requirements

- React application in `apps/web/`, with accessible routing and a production
  build that Replit can serve through the Node runtime.
- Node.js API in `apps/api/`, with explicit validation, authorization, error
  handling, rate limiting, and logging.
- PostgreSQL as the rewrite's authoritative application database on Replit,
  with the existing Hostinger MySQL retained as the read-only migration source.
- Same-origin deployment where practical; if separated, document CORS, CSRF,
  cookies, TLS, and OAuth callback behavior before implementation.
- Migration support for media blobs, JSON-like fields, slugs, redirects, soft
  deletes, drafts, and version/provenance history.
- Browser, API, migration, accessibility, and security test coverage.

## Candidate decisions for formal review

| Concern | Candidate set | Decision status |
|---|---|---|
| Web build | Vite-based React with Replit-compatible static output | Approved |
| API framework | Express | Approved |
| Runtime language | TypeScript on Node.js | Approved |
| Database access | PostgreSQL driver/query layer; compatibility tracked in #54 | In progress |
| Migrations | Tool compatible with chosen access layer and repeatable CI | Open |
| Validation | Schema validation library selected with API design | Open |
| Auth | Secure server sessions/cookies; OAuth only after provider review | Open |
| Media | Database blobs initially versus filesystem/object storage | Open |
| Tests | Unit, API/integration, migration, browser, accessibility, security | Open |

The options are candidates, not approvals. Each selected dependency is an
external coupling that must have its purpose, failure impact, and self-hosted
alternative documented before installation.

## Replit shape

The initial target shape is a Replit Node deployment serving the React static
build and API, backed by PostgreSQL and Replit-managed secrets. The runtime
must bind to the deployment-provided port and public interface. A split-origin
frontend/API boundary remains portable work in #53. Local development remains
the first implementation target; production deployment evidence is a later
release gate.

Replit account-specific limits, runtime logs, restart behavior, scheduler
execution, and rollback are deployment evidence. They do not reopen the
approved platform decision or block local implementation.

# Architecture Gate

No package installation or application implementation begins until this gate
is reviewed and the selected dependencies are recorded in
`docs/dependencies.md`.

Use `docs/architecture-decision-brief.md` for the current evidence-based
candidate comparison and `docs/architecture-options.md` for the broader
topology gallery.

## Requirements

- React application in `apps/web/`, with accessible routing and a production
  build that Hostinger can serve.
- Node.js API in `apps/api/`, with explicit validation, authorization, error
  handling, rate limiting, and logging.
- MySQL end-to-end to minimize translation from the legacy PHP/MySQL system
  and align with the intended Hostinger plan.
- Same-origin deployment where practical; if separated, document CORS, CSRF,
  cookies, TLS, and OAuth callback behavior before implementation.
- Migration support for media blobs, JSON-like fields, slugs, redirects, soft
  deletes, drafts, and version/provenance history.
- Browser, API, migration, accessibility, and security test coverage.

## Candidate decisions for formal review

| Concern | Candidate set | Decision status |
|---|---|---|
| Web build | Vite-based React or another Hostinger-compatible React build | Open |
| API framework | Express (simplicity candidate), NestJS, or Fastify | Open |
| Runtime language | TypeScript on Node.js | Open |
| MySQL access | Official driver/query layer or ORM | Open |
| Migrations | Tool compatible with chosen access layer and repeatable CI | Open |
| Validation | Schema validation library selected with API design | Open |
| Auth | Secure server sessions/cookies; OAuth only after provider review | Open |
| Media | Database blobs initially versus filesystem/object storage | Open |
| Tests | Unit, API/integration, migration, browser, accessibility, security | Open |

The options are candidates, not approvals. Each selected dependency is an
external coupling that must have its purpose, failure impact, and self-hosted
alternative documented before installation.

## Hostinger shape

The target deployment shape is a same-origin React static build plus Node API
and MySQL database, subject to account-specific hPanel verification. Local
development remains the first release target. Hostinger deployment and domain
cutover are not part of this gate’s implementation output.

Public Hostinger documentation is sufficient to justify evaluation, not
selection: Cloud plans document Node.js web applications, runtime logs,
environment variables, MySQL, and cron jobs, while general React guidance
raises a server-side-rendering/VPS caveat. The gate must therefore test the
exact client-rendered React + Node API shape against the account before any
deployment decision is recorded.

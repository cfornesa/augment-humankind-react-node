# Architecture Decision Brief

Status: provisional comparison. No option is selected and no dependency is
approved for installation. This brief narrows the later review using the
actual rewrite constraints: React, Node.js, MySQL, full user-facing parity,
local-first isolation, and a possible Hostinger managed Node deployment.

## Evaluation criteria

1. Can the frontend and API share an origin and secure cookie/session model?
2. Can the implementation preserve 323 legacy routes and explicit API
   compatibility without coupling UI components to database queries?
3. Can it support migrations, LONGBLOB/media decisions, drafts, versions,
   redirects, ownership, rate limits, and audit records?
4. Can one engineer and the existing PM -> engineer -> QA workflow understand,
   test, and operate it locally?
5. Can the resulting build fit the verified Hostinger Node workflow without
   requiring root access or an unverified external service?

## Candidate stack comparisons

| Candidate | Strengths for this rewrite | Risks/questions | Status |
|---|---|---|---|
| React/Vite + Express + TypeScript | Direct static-build integration, small HTTP surface, easy compatibility routes, low conceptual overhead | Requires deliberate module boundaries, validation, auth, error, and job conventions | Candidate |
| React/Vite + NestJS + TypeScript | Modular controllers/providers, dependency injection, testable application structure, Express or Fastify adapter | More framework ceremony and dependency surface for an early parity slice | Candidate |
| Full-stack React framework + MySQL | One application boundary can accelerate vertical slices and server-side data access | May complicate preserving legacy API behavior and verifying the exact Hostinger runtime/deployment shape | Candidate |

These are implementation candidates inside the broader deployment options in
`docs/architecture-options.md`. A split frontend/API deployment remains a
topology alternative, not an automatic requirement.

## Evidence currently available

- Vite documents static production output and a backend-integration path for
  serving assets through a traditional backend.
- NestJS documents a TypeScript architecture that can run over Express or
  Fastify.
- Express documents production security practices that are relevant to the
  API boundary.
- MySQL's Node documentation and the mysql2 documentation describe prepared
  statement support; connection pooling, transaction boundaries, and release
  behavior still require project-level tests.
- Hostinger documents Node.js web apps on Cloud plans, but the exact account
  workflow and the requested React static-build + Node API shape remain
  unverified.

## Approval record to complete

The architecture decision must state the selected candidate, rejected
alternatives, deployment topology, auth/session model, migration tool, media
strategy, test stack, and package versions. It must also update
`docs/dependencies.md` with each dependency's data exposure, failure impact,
and self-hosted alternative before installation. Use
`docs/external-integrations-inventory.md` to distinguish core local behavior
from provider integrations that should remain mocked or deferred.

## Source references

- https://vite.dev/guide/static-deploy.html
- https://vite.dev/guide/backend-integration
- https://docs.nestjs.com/applications/architecture
- https://expressjs.com/en/advanced/best-practice-security.html
- https://dev.mysql.com/doc/dev/connector-nodejs/latest/tutorial-Prepared_Statements.html
- https://sidorares.github.io/node-mysql2/docs/documentation/prepared-statements

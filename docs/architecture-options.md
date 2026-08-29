# Architecture Options Gallery

This is a reflection and decision worksheet, not an approval. The options
remain provisional until the Hostinger account evidence and local security
requirements are reviewed. The implied option is drawn from the stated
signals: local-first development, full user-facing parity, React + Node,
MySQL end-to-end, and a preference for Hostinger hosting. No design references
are needed for this infrastructure choice.

## Integrated

- Approach: A Vite React build and a TypeScript Node API live in one repository
  and are served from the same origin, backed directly by MySQL. The API owns
  sessions, validation, authorization, migrations, media, and scheduled jobs.
- Trade-off: Gives the clearest separation of concerns and simplest cookie/
  CSRF model; costs more explicit wiring between the web and API packages.
- Example: `/blog` is a React route, `/api/posts` is a same-origin API route,
  and production serves the built web assets plus Node endpoints under one
  Hostinger application shape.

## Fullstack

- Approach: A React full-stack framework owns page rendering, server handlers,
  sessions, and database access in one application. The boundary between UI
  and backend is framework-native rather than a separately designed API.
- Trade-off: Gives fast vertical-slice development and fewer moving parts;
  costs flexibility when preserving the legacy API and independently testing
  or scaling backend behavior.
- Example: `/blog` renders through the framework and `/api/posts` is a route
  handler in the same app, with MySQL access kept server-side.

## Split

- Approach: React is a separately deployed static frontend and Node is a
  separately hosted API/database service, joined by an explicit public API.
  Hostinger may serve the frontend while backend hosting is chosen for Node
  operational requirements.
- Trade-off: Gives deployment independence and clearer service isolation;
  costs cross-origin cookies, CSRF, CORS, TLS, logging, and vendor complexity.
- Example: `https://site.example/blog` calls
  `https://api.example/api/posts` with a documented authentication boundary.

## Reframe

- The underlying problem may be safe modernization and parity, not necessarily
  replacing every PHP runtime surface at once.
- Challenge: A strangler migration could put a React shell and compatibility
  layer in front of the existing application, reducing migration risk while
  postponing database and authentication replacement; this may conflict with
  the desire for a clean Node/MySQL rewrite.
- Does this change what you want to build?

## Decision checklist

Before selecting an option, record: Hostinger process/runtime evidence,
same-origin feasibility, session/cookie behavior, migration shape, media
limits, scheduled-job support, backup/restore behavior, local/test isolation,
and the cost of preserving the 323 legacy route declarations and API
contracts.

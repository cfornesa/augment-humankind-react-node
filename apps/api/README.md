# API application

Node.js/Express/TypeScript backend for the local-first rewrite. Run it through
the repository root with `npm run dev`, or use `npm run dev --workspace
@augment-humankind/api` for the API alone.

The API supports the database-independent `GET /health` route plus the
approved read/write compatibility boundaries documented in the root docs. It
does not perform migrations at startup. Replit PostgreSQL is configured with
`DATABASE_URL` (or `DB_DIALECT=postgres` plus explicit `DB_*` variables). MySQL
remains available for the read-only coexistence/migration source through the
preferred `LOCAL_DB_*` variables, explicit `DB_*` variables, or
`REWRITE_DATABASE_URL`. Each Node process uses its own bounded pool and waits
for available connections.

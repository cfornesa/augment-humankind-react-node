# API application

Node.js/Express/TypeScript backend for the local-first rewrite. Run it through
the repository root with `npm run dev`, or use `npm run dev --workspace
@augment-humankind/api` for the API alone.

The API supports the database-independent `GET /health` route plus the
approved read/write compatibility boundaries documented in the root docs. It
does not perform migrations at startup. MySQL can be configured with the
preferred `LOCAL_DB_*` variables, explicit `DB_*` variables, or
`REWRITE_DATABASE_URL`; the combined root dev runner passes the explicit
configuration through, including the shared production MySQL database target. Each
Node process uses its own bounded pool and waits for available connections.

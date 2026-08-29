# API application

Node.js/Express/TypeScript backend for the local-first rewrite. Run it through
the repository root with `npm run dev`, or use `npm run dev --workspace
@augment-humankind/api` for the API alone.

The API currently exposes only the database-independent `GET /health` route.
It does not load the copied `.env`, connect to MySQL, or perform migrations at
startup.

# Web application

React/Vite/TypeScript frontend for the local-first rewrite. Run it through the
repository root with `npm run dev`, or use `npm run dev --workspace
@augment-humankind/web` for the frontend alone.

The frontend currently contains the database-independent application shell.
Public routes and CMS behavior are implemented from the route matrix and
behavior crosswalk; the copied legacy application remains read-only.

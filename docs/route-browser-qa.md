# AH-07a route and canonical-link QA

This is a local-only, read-only verification pass for the routes implemented
by the rewrite. It does not contact Hostinger or the legacy production
database.

Start the approved local stack with `npm run dev`, then run:

```bash
node scripts/verify-routes.mjs
```

The probe verifies all six approved permanent redirect mappings in both the
Vite public shell and Express API, that an unknown public URL receives the
SPA HTML shell, and that an unknown API URL receives bounded `404` JSON. Set
`ROUTE_VERIFY_VITE_URL` and `ROUTE_VERIFY_API_URL` when local ports differ.

Visible browser QA must additionally inspect representative public routes
(`/`, `/p/{published-slug}`, `/blog`, `/portfolio`, and an unknown path).
Each routable non-admin page must have exactly one `link[rel="canonical"]`.
The canonical path is the published page URL when `/p/{slug}` is an alias;
otherwise it is the current public path, with query and fragment removed.
The configured `canonicalPublicUrl` supplies the canonical origin when
available; otherwise the local origin is used. Admin and not-found views do
not receive a canonical link.

Latest local evidence: the route probe passed 12 permanent redirect checks,
the Vite SPA fallback, and bounded API 404 JSON. Visible browser QA confirmed
canonical links for `/`, `/p/bio`, `/blog`, and `/portfolio`; `/p/bio`
resolved to the published `/bio` canonical URL. Unknown and admin views had no
canonical link, and no browser warning/error entries were observed.

# Legacy Route Verification Matrix

This is the route-by-route verification worksheet for the 323 declarations in
`legacy/public/app/router.php`; the exact method/path list is in
`docs/legacy-route-catalog.md` and the handler/feature mapping is in
`docs/legacy-route-handlers.md`. It is intentionally separate from the
behavior crosswalk: the crosswalk describes product disposition, while this
matrix records observable HTTP evidence.

Use `docs/api-compatibility-baseline.md` for known feed, redirect, auth,
media, and write-contract constraints while filling the matrix.

## Required columns

| Method | Legacy path pattern | Surface | Auth/role | Feature gate | Expected status/content type | Redirect target | Rewrite disposition | Evidence |
|---|---|---|---|---|---|---|---|---|
| GET | `/` | Public shell | Anonymous | None | Capture | None | Preserve | Pending browser capture |
| GET | `/blog` | Blog index | Anonymous | `blog` | Capture | None | Preserve | Pending browser capture |
| GET | `/api/site` | Read API | Anonymous | None | Capture JSON | None | Preserve contract | Pending API capture |
| GET | `/api/navigation` | Read API | Anonymous | None | Capture JSON | None | Preserve contract | Pending API capture |
| GET | `/media/{id}` | Media delivery | Public/authorization-dependent | Media | Capture bytes | None | Preserve | Pending byte/header capture |
| GET | `/pieces/{id}` | Artwork | Public/authorization-dependent | `pieces` | Capture HTML | None | Preserve | Pending browser capture |
| GET | `/collections/{slug}` | Collection | Public/authorization-dependent | `exhibit_collections` or platform collection | Capture HTML | None | Preserve | Pending browser capture |
| GET | `/embed/pieces/{id}/data` | Embed API | Anonymous | `pieces` | Capture JSON | None | Preserve contract | Pending API capture |
| POST | `/api/posts/{id}/comments` | Comment write | Auth/validation | Blog | Capture JSON/status | None | Preserve behavior | Pending API capture |
| POST | `/api/cron/publish-posts` | Scheduled job | Cron secret | Blog | Capture status | None | Preserve behavior | Pending isolated job test |
| GET | `/user/settings` | User account | Authenticated | None | Capture HTML | None | Preserve behavior | Pending browser capture |
| GET | `/admin` | Admin | Administrator | None | Capture HTML | None | Preserve behavior | Pending browser capture |

## Route families to enumerate

- Public pages, blog, categories, search, feeds, exports, and legacy redirects.
- Media, portfolio, artwork, exhibits, collections, embeds, immersive routes,
  and runtime assets.
- Read APIs for site, navigation, pages, posts, categories, feeds, artwork,
  collections, media, profile photos, and runtimes.
- Comment/reaction APIs and cron endpoints.
- User login, logout, OAuth/magic-link callbacks, settings, profiles, and
  profile media.
- Admin pages and writes for CMS, forms, blog, portfolio, media, trash,
  features, site identity, users, AI, connections, navigation, and exports.

## Capture protocol

For each route, capture the legacy response in a safe environment using
non-mutating requests first. Record status, headers relevant to caching and
security, content type, redirect location, representative body shape, auth
state, feature state, and error behavior. Mutating routes require an isolated
development database and disposable fixtures before they are exercised.

Do not call live cron, OAuth, syndication, upload, delete, purge, or provider
routes during discovery. Public URL deletion or contract changes remain
approval gates.

# Live database read-only audit

Audit date: 2026-08-30

This is a metadata and exact-row-count audit of the existing PHP production
database. It was run through the guarded command:

```text
READ_ONLY_LIVE_DB_CONFIRM=YES npm run db:inspect
```

The command issued only `SELECT` and `information_schema` queries. No INSERT,
UPDATE, DELETE, DDL, import, migration, export, or application write was
performed. Credentials, row contents, media bytes, and secret fields were not
printed or recorded.

## Local rewrite export evidence

On 2026-08-29, the approved live source was queried read-only through the
project's `mysql2` export script. The temporary SQL copy contained 41
non-secret base tables and was not committed. After correcting JSON object
serialization in the exporter, the sanitized export was imported twice into
the local rewrite target; both imports completed successfully.
The export excluded sessions, verification tokens, OAuth accounts/apps,
platform connections, AI vendor credentials/settings, and post syndication
credentials.

The export checksum was recorded locally for provenance but is intentionally
not repeated in repository documentation. The disposable test database is
the deterministic `${LOCAL_DB_NAME}_test` target and can be reset with
`npm run db:test:reset`.

## Observed source facts

| Measure | Result |
|---|---:|
| Database engine/version | MariaDB 11.8.8-MariaDB-log |
| Tables | 49 |
| Columns | 590 |
| Foreign-key columns | 40 |
| Art pieces | 116 |
| Art-piece versions | 270 |
| Version media-reference rows | 0 |
| Media files | 230 |
| Media assets | 102 |
| Posts | 13 |
| Categories | 6 |
| Pages | 6 |
| Page sections | 8 |
| Navigation items | 10 |
| Platform collections | 5 |
| Platform collection items | 25 |
| Platform connections | 2 |
| Post syndications | 1 |
| AI vendor profiles | 7 |
| AI vendor keys | 7 |
| Theme-code rows | 1 |
| Theme snapshots | 0 |
| Exhibits | 2 |
| Exhibit media items | 4 |
| Comments | 2 |
| Users | 2 |
| Profile-photo assets | 0 |
| Audit-log events | 2,384 |

The complete per-table exact row-count output is reproducible by rerunning the
guarded command; it is intentionally not duplicated here. The live source is
still authoritative for read parity, while all write, migration, rollback,
and destructive verification requires an isolated target. The refreshed
inspection also confirmed that the source contains the theme, AI, OAuth, media,
collection, feed, and audit tables required to adapt the remaining PHP
capabilities into the React/Node application.

## Consequences for the rewrite

- The live schema is materially populated and must remain a read-only source
  during local development.
- Media completeness cannot rely only on `art_piece_version_media_refs`,
  because the current source has zero rows there; source-code references and
  other legacy relationships must continue to be reconciled.
- The current export implementation preserves the observed binary media
  classes, and exact key-table counts plus aggregate media-byte hashes match
  the live source in the local rewrite target.
- This audit satisfies the local import portion of AH-03. Full domain-level
  behavior reconciliation remains under AH-04, AH-05, and AH-12.

## Read-parity smoke evidence

The API was started on a temporary local port with the same approved live
configuration and then stopped after read-only checks. These endpoints all
returned `200`:

`/health`, `/api/site`, `/api/navigation`, `/api/pages`, `/api/posts`,
`/api/categories`, `/api/art-pieces`, `/api/exhibits`, `/api/collections`,
`/api/feeds/atom`, and `/api/feeds/json`.

The API responses were observed as JSON for the data endpoints,
`application/atom+xml` for Atom, and `application/feed+json` for JSON Feed.
The smoke test did not call any POST, PUT, PATCH, or DELETE route and did not
record response contents.

The live-backed read probe was repeated on 2026-08-29 with local database
variables removed from the API environment. `/health`, `/api/site`,
`/api/navigation`, `/api/pages`, `/api/posts?limit=5`, `/api/categories`,
`/api/art-pieces?limit=5`, `/api/exhibits`, `/api/collections?limit=5`,
`/api/feeds/atom`, and `/api/feeds/json` each returned HTTP 200. The temporary
process was stopped immediately after the probe.

## Local browser smoke evidence

On 2026-08-29, the populated local rewrite database was served through the
Vite development server and inspected in the local browser. The root shell,
`/blog`, and `/portfolio` rendered their expected headings; the browser
reported no console errors during the blog and portfolio navigation checks.
The check was read-only and did not submit forms or invoke mutation routes.

## Artifact download smoke evidence

A fresh API process was started on a temporary local port with the approved
live configuration. Five real art-piece download requests returned `200`
`application/zip` responses ranging from approximately 8.9 MB to 19.6 MB;
four real collection download requests also returned `200`
`application/zip` responses. The checks reported only numeric IDs/slugs,
status, content type, and byte size, and did not persist archive contents.

An earlier attempt against a stale temporary process returned bounded `503`
responses; a fresh process resolved that discrepancy. The stale process was
stopped before concluding the check.

## Content and media profile

A second read-only aggregate query profiled formats and relationship types
without returning content values:

| Area | Observed distribution |
|---|---|
| Posts | 11 published HTML, 1 published plain, 1 draft HTML |
| Pages | 3 published HTML, 3 draft HTML |
| Post sections | 4 rows |
| Exhibit media | 3 image, 1 iframe |
| Collection items | 25 `art_piece` items |
| Art pieces | 110 active, 2 archived, 4 draft |
| Version generation modes | 201 unset, 16 `aframe`, 1 `c2`, 17 `c2_interactive`, 1 `svg`, 34 `three` |

This confirms that rich HTML rendering and iframe/image exhibit behavior are
not hypothetical edge cases. The current page API preserves a plain-text
compatibility projection alongside stored `contentHtml`; React renders that
field only through the approved allowlist sanitizer. Truthful media and
embedded-content behavior remain explicit implementation boundaries.

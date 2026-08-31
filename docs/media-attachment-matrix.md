# Media attachment matrix

This matrix is the issue-level scope record for FP-04a/#22. The production
MySQL database is the authoritative shared backend used by both the existing
PHP site and this React/Node replacement. The local MySQL database is the
write-enabled development target; production remains read-only during local
verification.

| Legacy owner | React/Node workflow | Media boundary | Lifecycle evidence |
| --- | --- | --- | --- |
| Pages | Admin page editor selects confirmed image for Open Graph metadata; public page renders it | `pages.og_image` points to approved `/media/:id` delivery or an external URL | page editor/API tests; confirmed-only picker |
| Posts | Admin post editor selects confirmed featured image; public post renders it | `posts.featured_image_url` points to approved `/media/:id` delivery or an external URL | post editor/API tests; confirmed-only picker |
| Pieces | Admin artwork editor uploads/captures inspected thumbnail and selects confirmed version media references | `art_pieces.thumbnail_url`; `art_piece_version_media_refs` | artwork/version API tests; confirmed-only picker; runtime preview |
| Versions | Version media references are edited with the artwork editor and validated against ready local media | `art_piece_version_media_refs.media_file_id` | repository validation and version persistence tests |
| Exhibits | Admin exhibit editor selects confirmed primary/poster media, edits ordered metadata, and removes items | `exhibit_media_items` | ordered replacement, type/reference, and exhibit API tests |
| Native collections | Admin collection editor attaches/detaches exhibits and preserves order | `collection_exhibits` | collection persistence and ordering tests |
| Platform collections | Admin platform collection editor attaches/detaches pieces and ready migrated media assets, preserving order | `platform_collection_items` | platform collection API/UI tests |
| Forms | No media-bearing column or legacy attachment relationship exists; form sections are attachable to pages, not binary media | N/A by source schema | form/page-section tests establish the non-media boundary |
| Site assets | Admin site-identity surface previews, replaces, and deletes stored site binaries | `site_assets` LONGBLOB; source schema has no owner/trash relation | delivery, replacement, broken-media, and admin UI tests |
| Profile photos | Authenticated profile settings and admin user profile surfaces upload, replace, preview, and remove photos | `profile_photo_assets.user_id` | ownership-linked repository/API tests and authenticated UI inspection |

All selectable native media is filtered to confirmed/ready records, and all
binary writes use server-side byte inspection and bounded size/type checks.
Native `media_files` rows created after local migration 0004 carry
`owner_user_id`; legacy/imported rows remain nullable. The production schema
fallback preserves coexistence until a separately approved production DDL
change is scheduled.

The applicable destructive states are covered by the native media manager and
recycle-bin flows: replacement returns a file to draft, trash is reversible,
and permanent deletion is explicit. Site assets and profile photos follow
their source-schema lifecycle, which has no equivalent native trash relation.

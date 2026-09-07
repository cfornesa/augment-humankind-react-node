# Public detail loading boundary

Public detail pages must not make optional features a prerequisite for the
primary CMS response. In particular, a disabled comments feature or a missing
optional comments endpoint must not reject the collection, piece, or exhibit
detail view. Load the primary resource and optional resources independently,
with bounded failure states, so thumbnails, excerpts, runtime previews, and
navigation remain usable.

The PHP detail contract is also broader than a title and raw description: it
includes thumbnail-backed cards, concise excerpts, embed/immersive actions,
piece-stage controls, version context, and safe runtime failure handling.

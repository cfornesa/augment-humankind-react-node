# Content and data integrity

The former CMS treats authored content, media metadata, ordering, drafts, and
version history as distinct concerns. Preserve identity, ownership, version
provenance, and partial-update semantics explicitly rather than rebuilding
whole records from form defaults.

Media should be draft-first: an asset is not reusable until its metadata and
readiness are persisted. Schema changes must be reviewable, tested against the
supported database, and never run against production as an exploratory test.

Do not fabricate absent feature data merely to satisfy a renderer or form. A
missing optional block must remain absent, and a missing capability must
produce a visible, bounded fallback rather than silently changing meaning.


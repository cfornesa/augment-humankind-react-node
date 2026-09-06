-- Version numbers are historical metadata and are not unique across retained
-- art-piece history. Replit's schema gate can otherwise propose adding this
-- target-only constraint during publish, which fails on preserved duplicates.
ALTER TABLE art_piece_versions
  DROP CONSTRAINT IF EXISTS art_piece_versions_piece_version_unique;

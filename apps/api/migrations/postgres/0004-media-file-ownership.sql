ALTER TABLE media_files
  ADD COLUMN IF NOT EXISTS owner_user_id VARCHAR(191) NULL;

CREATE INDEX IF NOT EXISTS media_files_owner_user_id_idx ON media_files(owner_user_id);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'media_files_owner_user_id_fk'
  ) THEN
    ALTER TABLE media_files
      ADD CONSTRAINT media_files_owner_user_id_fk
      FOREIGN KEY (owner_user_id) REFERENCES users(id) ON DELETE SET NULL;
  END IF;
END $$;

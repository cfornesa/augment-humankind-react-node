ALTER TABLE media_files
  ADD COLUMN owner_user_id VARCHAR(191) NULL AFTER id,
  ADD KEY media_files_owner_user_id_idx (owner_user_id),
  ADD CONSTRAINT media_files_owner_user_id_fk
    FOREIGN KEY (owner_user_id) REFERENCES users(id) ON DELETE SET NULL;

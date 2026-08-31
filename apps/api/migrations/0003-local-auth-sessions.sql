CREATE TABLE IF NOT EXISTS sessions (
    session_token VARCHAR(255) NOT NULL PRIMARY KEY,
    user_id      VARCHAR(191) NOT NULL,
    expires      TIMESTAMP(3) NOT NULL,
    KEY sessions_user_id_idx (user_id),
    CONSTRAINT sessions_user_id_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

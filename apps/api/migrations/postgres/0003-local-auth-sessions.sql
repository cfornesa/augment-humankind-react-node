CREATE TABLE IF NOT EXISTS sessions (
    session_token VARCHAR(255) NOT NULL PRIMARY KEY,
    user_id      VARCHAR(191) NOT NULL,
    expires      TIMESTAMP(3) NOT NULL,
    CONSTRAINT sessions_user_id_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions(user_id);

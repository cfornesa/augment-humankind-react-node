CREATE TABLE IF NOT EXISTS rewrite_rate_limits (
    scope              VARCHAR(128) NOT NULL,
    subject            VARCHAR(255) NOT NULL,
    window_started_at  TIMESTAMP(3) NOT NULL,
    request_count      INTEGER NOT NULL DEFAULT 0 CHECK (request_count >= 0),
    PRIMARY KEY (scope, subject)
);

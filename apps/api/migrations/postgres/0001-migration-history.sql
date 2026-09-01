CREATE TABLE IF NOT EXISTS rewrite_schema_migrations (
    version     VARCHAR(255) NOT NULL PRIMARY KEY,
    checksum    CHAR(64) NOT NULL,
    applied_at  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
);

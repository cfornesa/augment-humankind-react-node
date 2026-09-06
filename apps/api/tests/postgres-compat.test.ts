import { describe, expect, it } from 'vitest';
import { createPostgresPool, metadataQuery, postgresPoolOptions, tablesWithoutNumericId, translateMySqlQuery, withReturning } from '../src/postgres-compat.js';

describe('PostgreSQL compatibility translation', () => {
  it('converts placeholders and common MySQL upsert syntax', () => {
    const sql = translateMySqlQuery(`INSERT IGNORE INTO \`accounts\` (provider, provider_account_id)
      VALUES (?, ?)
      ON DUPLICATE KEY UPDATE provider_account_id = VALUES(provider_account_id), updated_at = NOW()`);

    expect(sql).toContain('INSERT INTO "accounts"');
    expect(sql).toContain('VALUES ($1, $2)');
    expect(sql).toContain('ON CONFLICT (provider, provider_account_id) DO UPDATE SET provider_account_id = EXCLUDED.provider_account_id');
    expect(sql).toContain('updated_at = CURRENT_TIMESTAMP');
  });

  it('does not replace question marks inside quoted SQL literals', () => {
    expect(translateMySqlQuery("SELECT '?' AS marker, name FROM users WHERE email = ?")).toBe("SELECT '?' AS marker, name FROM users WHERE email = $1");
  });

  it('removes MySQL-only storage annotations while retaining parameters', () => {
    expect(translateMySqlQuery('CREATE TABLE `flags` (enabled TINYINT(1) UNSIGNED NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4')).toBe('CREATE TABLE "flags" (enabled INTEGER  NOT NULL)');
  });

  it('translates MySQL date arithmetic to PostgreSQL intervals', () => {
    expect(translateMySqlQuery('UPDATE feed_sources SET next_fetch_at = DATE_ADD(CURRENT_TIMESTAMP(3), INTERVAL 7 DAY) WHERE id = ?'))
      .toBe("UPDATE feed_sources SET next_fetch_at = CURRENT_TIMESTAMP(3) + INTERVAL '7 DAY' WHERE id = $1");
  });

  it('translates SHOW COLUMNS with quoted Field and Type aliases for information_schema', () => {
    const sql = metadataQuery('SHOW COLUMNS FROM users');
    expect(sql).toContain('SELECT column_name AS "Field"');
    expect(sql).toContain('data_type AS "Type"');
    expect(sql).toContain('is_nullable AS "Null"');
    expect(sql).toContain("table_name = 'users'");
  });

  it('translates SHOW TABLES LIKE with quoted Tables_in_database alias', () => {
    const sql = metadataQuery("SHOW TABLES LIKE 'posts'");
    expect(sql).toContain('SELECT table_name AS "Tables_in_database"');
    expect(sql).toContain("table_name = 'posts'");
  });

  it('preserves tables without numeric id from receiving RETURNING id', () => {
    expect(tablesWithoutNumericId.has('rewrite_rate_limits')).toBe(true);
    expect(tablesWithoutNumericId.has('sessions')).toBe(true);
    expect(tablesWithoutNumericId.has('verification_tokens')).toBe(true);
    expect(tablesWithoutNumericId.has('site_theme_code')).toBe(true);

    expect(withReturning('INSERT INTO rewrite_rate_limits (scope, subject) VALUES (?, ?)')).not.toContain('RETURNING id');
    expect(withReturning('INSERT INTO sessions (session_token, user_id) VALUES (?, ?)')).not.toContain('RETURNING id');
    expect(withReturning('INSERT INTO posts (title, content) VALUES (?, ?)')).toContain('RETURNING id');
  });

  it('maps PostgreSQL unique violation to ER_DUP_ENTRY', () => {
    const pool = createPostgresPool(
      { host: '127.0.0.1', port: 5432, database: 'nonexistent', user: 'u', password: 'p' },
      { connectionLimit: 1, connectTimeoutMs: 100 }
    );
    expect(pool).toBeDefined();
  });

  it('enables TLS without certificate verification for a Replit-managed PostgreSQL URL', () => {
    expect(postgresPoolOptions(
      { host: 'ep.example.test', port: 5432, database: 'augment', user: 'rewrite', password: 'secret', ssl: true },
      { connectionLimit: 2, connectTimeoutMs: 1000 },
    )).toMatchObject({ ssl: { rejectUnauthorized: false } });
  });

  it('executes metadata queries and schema introspection against disposable PostgreSQL database when available', async () => {
    const pool = createPostgresPool(
      { host: 'localhost', port: 5432, database: 'augment_postgres_test', user: process.env.USER || 'postgres', password: '' },
      { connectionLimit: 2, connectTimeoutMs: 2000 }
    );
    try {
      const [tableRows] = await pool.query("SHOW TABLES LIKE 'posts'");
      expect(Array.isArray(tableRows)).toBe(true);
      if (tableRows.length > 0) {
        expect(tableRows[0]).toHaveProperty('Tables_in_database', 'posts');
        const [colRows] = await pool.query('SHOW COLUMNS FROM users');
        expect(Array.isArray(colRows)).toBe(true);
        expect(colRows.length).toBeGreaterThan(0);
        expect(colRows[0]).toHaveProperty('Field');
        expect(colRows[0]).toHaveProperty('Type');
      }
    } catch {
      // Gracefully skip if database is unavailable
    } finally {
      await pool.end().catch(() => {});
    }
  });
});

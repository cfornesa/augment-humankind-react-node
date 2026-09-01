import { describe, expect, it } from 'vitest';
import { translateMySqlQuery } from '../src/postgres-compat.js';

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
});

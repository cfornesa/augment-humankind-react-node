import mysql from 'mysql2/promise';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PublicReadRepository, type QueryableDatabase } from '../src/database.js';

const localConfig = {
  host: process.env.LOCAL_DB_HOST,
  database: process.env.LOCAL_DB_NAME,
  user: process.env.LOCAL_DB_USER,
  password: process.env.LOCAL_DB_PASS,
};
const hasLocalConfig = Object.values(localConfig).every((value) => value !== undefined);

describe.skipIf(!hasLocalConfig)('media lifecycle against the local MySQL schema', () => {
  let connection: mysql.PoolConnection;
  let pool: mysql.Pool;
  let repository: PublicReadRepository;

  beforeAll(async () => {
    pool = mysql.createPool({ ...localConfig, port: 3306 });
    connection = await pool.getConnection();
    await connection.beginTransaction();
    // This guarded suite exercises the historical MySQL parity source directly;
    // the active runtime supplies the PostgreSQL compatibility adapter.
    repository = new PublicReadRepository(connection as unknown as QueryableDatabase);
  });

  afterAll(async () => {
    await connection.rollback();
    connection.release();
    await pool.end();
  });

  it('creates, confirms, replaces, soft-deletes, and permanently deletes a LONGBLOB row', async () => {
    const data = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const id = await repository.createMediaFile(data, 'image/png', 'integration.png');
    expect(id).toBeGreaterThan(0);
    expect(await repository.confirmMediaFile(id, 'Integration', 'Integration image')).toBe(true);
    expect(await repository.replaceMediaFile(id, data, 'image/png', 'integration-replaced.png')).toBe(true);
    expect(await repository.softDeleteMediaFile(id)).toBe(true);
    expect(await repository.hardDeleteMediaFile(id)).toBe(true);
    expect(await repository.hardDeleteMediaFile(id)).toBe(false);
  });
});

import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import mysql from 'mysql2/promise';

if (process.env.NODE_ENV === 'production' || process.env.LOCAL_DB_MIGRATION_CONFIRM !== 'YES') {
  throw new Error('Refusing migration: set LOCAL_DB_MIGRATION_CONFIRM=YES for a non-production local database');
}

const required = ['LOCAL_DB_HOST', 'LOCAL_DB_NAME', 'LOCAL_DB_USER', 'LOCAL_DB_PASS'];
const missing = required.filter((name) => !process.env[name]);
if (missing.length > 0) throw new Error(`Missing local database configuration: ${missing.join(', ')}`);
const migrationsDirectory = path.resolve('apps/api/migrations');
const files = (await fs.readdir(migrationsDirectory))
  .filter((file) => /^\d{4}-[a-z0-9-]+\.sql$/u.test(file))
  .sort();
if (files.length === 0) throw new Error('No versioned local migrations found');

const connection = await mysql.createConnection({
  host: process.env.LOCAL_DB_HOST,
  port: Number(process.env.LOCAL_DB_PORT || 3306),
  database: process.env.LOCAL_DB_NAME,
  user: process.env.LOCAL_DB_USER,
  password: process.env.LOCAL_DB_PASS,
  charset: 'utf8mb4',
  multipleStatements: true,
  connectTimeout: 10_000,
});

try {
  await connection.query(`CREATE TABLE IF NOT EXISTS rewrite_schema_migrations (
    version VARCHAR(255) NOT NULL PRIMARY KEY,
    checksum CHAR(64) NOT NULL,
    applied_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
  )`);
  const [appliedRows] = await connection.query('SELECT version, checksum FROM rewrite_schema_migrations ORDER BY version');
  const applied = new Map(appliedRows.map((row) => [String(row.version), String(row.checksum)]));
  const results = [];

  for (const file of files) {
    const sql = await fs.readFile(path.join(migrationsDirectory, file), 'utf8');
    const checksum = createHash('sha256').update(sql).digest('hex');
    const previous = applied.get(file);
    if (previous) {
      if (previous !== checksum) throw new Error(`Applied migration checksum changed: ${file}`);
      results.push({ version: file, status: 'already_applied' });
      continue;
    }
    await connection.beginTransaction();
    try {
      await connection.query(sql);
      await connection.query('INSERT INTO rewrite_schema_migrations (version, checksum) VALUES (?, ?)', [file, checksum]);
      await connection.commit();
      results.push({ version: file, status: 'applied' });
    } catch (error) {
      await connection.rollback();
      throw error;
    }
  }

  console.log(JSON.stringify({ ok: true, database: process.env.LOCAL_DB_NAME, migrations: results, readOnly: false }));
} finally {
  await connection.end();
}

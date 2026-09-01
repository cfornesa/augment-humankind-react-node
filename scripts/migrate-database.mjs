import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import mysql from 'mysql2/promise';
import pg from 'pg';

const dialect = process.env.DB_DIALECT || (process.env.DATABASE_URL?.startsWith('postgres') ? 'postgres' : 'mysql');
if (!['mysql', 'postgres'].includes(dialect)) throw new Error(`Unsupported DB_DIALECT: ${dialect}`);
if (process.env.NODE_ENV === 'production') throw new Error('Refusing schema migration with NODE_ENV=production');
const confirmation = dialect === 'postgres' ? process.env.POSTGRES_MIGRATION_CONFIRM : process.env.LOCAL_DB_MIGRATION_CONFIRM;
if (confirmation !== 'YES') {
  throw new Error(`Refusing ${dialect} migration: set ${dialect === 'postgres' ? 'POSTGRES_MIGRATION_CONFIRM' : 'LOCAL_DB_MIGRATION_CONFIRM'}=YES`);
}

const directory = path.resolve('apps/api/migrations', dialect);
const files = (await fs.readdir(directory)).filter((file) => /^\d{4}-[a-z0-9-]+\.sql$/u.test(file)).sort();
if (files.length === 0) throw new Error(`No ${dialect} migrations found`);

let connection;
let placeholders;
if (dialect === 'postgres') {
  const config = process.env.DATABASE_URL
    ? { connectionString: process.env.DATABASE_URL }
    : { host: process.env.DB_HOST, port: Number(process.env.DB_PORT || 5432), database: process.env.DB_NAME, user: process.env.DB_USER, password: process.env.DB_PASS };
  connection = await new pg.Client(config);
  await connection.connect();
  placeholders = (sql) => {
    let parameter = 0;
    return sql.replaceAll('?', () => `$${++parameter}`);
  };
} else {
  const required = ['LOCAL_DB_HOST', 'LOCAL_DB_NAME', 'LOCAL_DB_USER', 'LOCAL_DB_PASS'];
  const missing = required.filter((name) => !process.env[name]);
  if (missing.length > 0) throw new Error(`Missing local database configuration: ${missing.join(', ')}`);
  connection = await mysql.createConnection({ host: process.env.LOCAL_DB_HOST, port: Number(process.env.LOCAL_DB_PORT || 3306), database: process.env.LOCAL_DB_NAME, user: process.env.LOCAL_DB_USER, password: process.env.LOCAL_DB_PASS, charset: 'utf8mb4', multipleStatements: true, connectTimeout: 10_000 });
  placeholders = (sql) => sql;
}

const query = async (sql, values = []) => {
  if (dialect === 'postgres') return connection.query(placeholders(sql), values);
  return connection.query(sql, values);
};

try {
  await query(`CREATE TABLE IF NOT EXISTS rewrite_schema_migrations (
    version VARCHAR(255) NOT NULL PRIMARY KEY,
    checksum CHAR(64) NOT NULL,
    applied_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
  )`);
  const appliedResult = await query('SELECT version, checksum FROM rewrite_schema_migrations ORDER BY version');
  const appliedRows = dialect === 'postgres' ? appliedResult.rows : appliedResult[0];
  const applied = new Map(appliedRows.map((row) => [String(row.version), String(row.checksum)]));
  const results = [];
  for (const file of files) {
    const sql = await fs.readFile(path.join(directory, file), 'utf8');
    const checksum = createHash('sha256').update(sql).digest('hex');
    const previous = applied.get(file);
    if (previous) {
      if (previous !== checksum) throw new Error(`Applied migration checksum changed: ${file}`);
      results.push({ version: file, status: 'already_applied' });
      continue;
    }
    await query('BEGIN');
    try {
      await query(sql);
      await query('INSERT INTO rewrite_schema_migrations (version, checksum) VALUES (?, ?)', [file, checksum]);
      await query('COMMIT');
      results.push({ version: file, status: 'applied' });
    } catch (error) {
      await query('ROLLBACK');
      throw error;
    }
  }
  console.log(JSON.stringify({ ok: true, dialect, migrations: results, readOnly: false }));
} finally {
  await connection.end();
}

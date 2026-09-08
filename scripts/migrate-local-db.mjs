import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import pg from 'pg';

if (process.env.NODE_ENV === 'production') {
  throw new Error('Refusing migration in production. Apply reviewed migrations through the production release procedure.');
}
if (process.env.DATABASE_MIGRATION_CONFIRM !== 'YES') {
  throw new Error('Refusing migration: set DATABASE_MIGRATION_CONFIRM=YES for a non-production PostgreSQL database.');
}
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl || !/^postgres(?:ql)?:\/\//iu.test(databaseUrl)) {
  throw new Error('DATABASE_URL must be a postgresql:// or postgres:// connection URL.');
}
const url = new URL(databaseUrl);
if (!url.hostname || !url.pathname.slice(1)) throw new Error('DATABASE_URL must include a host and database name.');

const migrationsDirectory = path.resolve('apps/api/migrations');
const files = (await fs.readdir(migrationsDirectory)).filter((file) => /^\d{4}-[a-z0-9-]+\.sql$/u.test(file)).sort();
if (files.length === 0) throw new Error('No versioned PostgreSQL migrations found');

// Active migration files contain ordinary SQL statements; this splitter
// preserves semicolons within quoted strings and ignores `--` line comments
// and `/* */` block comments, whose text may itself contain semicolons.
function statements(sql) {
  const result = []; let start = 0; let quote = ''; let lineComment = false; let blockComment = false;
  for (let index = 0; index < sql.length; index += 1) {
    const char = sql[index];
    const next = sql[index + 1];
    if (lineComment) {
      if (char === '\n') lineComment = false;
      continue;
    }
    if (blockComment) {
      if (char === '*' && next === '/') { blockComment = false; index += 1; }
      continue;
    }
    if (quote) {
      if (char === quote && next === quote && (quote === '\'' || quote === '"')) index += 1;
      else if (char === quote) quote = '';
    } else if (char === '-' && next === '-') { lineComment = true; index += 1; }
    else if (char === '/' && next === '*') { blockComment = true; index += 1; }
    else if (char === '\'' || char === '"') quote = char;
    else if (char === ';') { const statement = sql.slice(start, index).trim(); if (statement) result.push(statement); start = index + 1; }
  }
  const finalStatement = sql.slice(start).trim(); if (finalStatement) result.push(finalStatement);
  return result;
}

const pool = new pg.Pool({ connectionString: databaseUrl, connectionTimeoutMillis: 10_000 });
const client = await pool.connect();
try {
  await client.query('SELECT pg_advisory_lock(hashtext($1))', ['augment-humankind-schema-migrations']);
  await client.query(`CREATE TABLE IF NOT EXISTS rewrite_schema_migrations (
    version VARCHAR(255) PRIMARY KEY, checksum CHAR(64) NOT NULL,
    applied_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
  )`);
  const appliedRows = await client.query('SELECT version, checksum FROM rewrite_schema_migrations ORDER BY version');
  const applied = new Map(appliedRows.rows.map((row) => [String(row.version), String(row.checksum)]));
  const results = [];
  for (const file of files) {
    const sql = await fs.readFile(path.join(migrationsDirectory, file), 'utf8');
    const checksum = createHash('sha256').update(sql).digest('hex');
    const previous = applied.get(file);
    if (previous) {
      if (previous !== checksum) throw new Error(`Applied migration checksum changed: ${file}`);
      results.push({ version: file, status: 'already_applied' }); continue;
    }
    try {
      await client.query('BEGIN');
      for (const statement of statements(sql)) await client.query(statement);
      await client.query('INSERT INTO rewrite_schema_migrations (version, checksum) VALUES ($1, $2)', [file, checksum]);
      await client.query('COMMIT');
      results.push({ version: file, status: 'applied' });
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined); throw error;
    }
  }
  console.log(JSON.stringify({ ok: true, database: url.pathname.slice(1), migrations: results, readOnly: false }));
} finally {
  await client.query('SELECT pg_advisory_unlock(hashtext($1))', ['augment-humankind-schema-migrations']).catch(() => undefined);
  client.release();
  await pool.end();
}
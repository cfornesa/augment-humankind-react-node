import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import mysql from 'mysql2/promise';
import pg from 'pg';

const { Client } = pg;

export const EXCLUDED_TABLES = new Set([
  'sessions',
  'verification_tokens',
  'accounts',
  'platform_connections',
  'platform_oauth_apps',
  'user_ai_vendor_keys',
  'user_ai_vendor_settings',
  'post_syndications',
  // Rewrite-local bookkeeping is not part of the legacy source mapping.
  'rewrite_schema_migrations',
  'rewrite_rate_limits',
]);

export const APPROVED_TARGET_ONLY_COLUMNS = new Map([
  ['media_files', new Set(['owner_user_id'])],
]);

const RETIRED_COLUMNS = new Set([
  'forms.encrypted_recaptcha_secret',
  'art_piece_versions.attempt_sequence_token',
  'site_theme_snapshots.attempt_sequence_token',
]);

const quoteMysql = (value) => `\`${String(value).replaceAll('`', '``')}\``;
const quotePg = (value) => `"${String(value).replaceAll('"', '""')}"`;
const field = (row, name) => row[name] ?? row[name.toUpperCase()] ?? row[name.toLowerCase()];

export function validateDisposablePostgresUrl(value) {
  if (!value) throw new Error('PARITY_POSTGRES_URL is required');
  let url;
  try { url = new URL(value); } catch { throw new Error('PARITY_POSTGRES_URL must be a valid PostgreSQL URL'); }
  if (!['postgres:', 'postgresql:'].includes(url.protocol)) throw new Error('PARITY_POSTGRES_URL must use PostgreSQL');
  const host = url.hostname || 'localhost';
  const database = decodeURIComponent(url.pathname.replace(/^\//u, ''));
  if (!['localhost', '127.0.0.1', '::1'].includes(host)) throw new Error('PostgreSQL parity target must be loopback');
  if (!/test|dev|disposable|sandbox|preview/iu.test(database)) throw new Error('PostgreSQL parity target must be named test/dev/disposable/sandbox/preview');
  return { url, host, database };
}

export function canonicalValue(value) {
  if (Buffer.isBuffer(value) || value instanceof Uint8Array) return { type: 'bytes', hex: Buffer.from(value).toString('hex') };
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'bigint') return `${value}n`;
  if (Array.isArray(value)) return value.map(canonicalValue);
  if (typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map((key) => [key, canonicalValue(value[key])]));
  }
  return value;
}

export function digestRows(rows, columns) {
  const digest = createHash('sha256');
  for (const row of rows) {
    const values = columns.map((column) => canonicalValue(row[column] ?? row[column.toUpperCase()] ?? row[column.toLowerCase()]));
    const encoded = JSON.stringify(values);
    digest.update(`${encoded.length}:`);
    digest.update(encoded);
  }
  return digest.digest('hex');
}

function normalizeTimestamp(value) {
  const wallClock = (date) => `${date.getFullYear().toString().padStart(4, '0')}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}T${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}:${date.getSeconds().toString().padStart(2, '0')}.${date.getMilliseconds().toString().padStart(3, '0')}`;
  if (value instanceof Date) return wallClock(value);
  if (typeof value !== 'string') return value;
  const candidate = value.includes('T') ? value : value.replace(' ', 'T');
  if (!/[zZ]|[+-]\d{2}:?\d{2}$/u.test(candidate)) {
    const [date, time = '00:00:00'] = candidate.split('T');
    const [clock, fraction = ''] = time.split('.');
    return `${date}T${clock}.${fraction.padEnd(3, '0').slice(0, 3)}`;
  }
  const parsed = new Date(candidate);
  return Number.isNaN(parsed.valueOf()) ? value : wallClock(parsed);
}

export function canonicalMappedValue(value, column) {
  if (RETIRED_COLUMNS.has(`${column.table}.${column.name}`)) return null;
  if (value === null || value === undefined) return null;
  const sourceType = String(column.dataType || '').toLowerCase();
  const targetType = String(column.target?.dataType || '').toLowerCase();
  const integerTypes = ['tinyint', 'smallint', 'mediumint', 'int', 'integer', 'bigint', 'serial', 'bigserial'];
  if (integerTypes.includes(sourceType) && integerTypes.includes(targetType)) {
    try { return `${BigInt(String(value))}n`; } catch { return value; }
  }
  if (['json', 'jsonb'].includes(targetType)) {
    if (typeof value === 'string' && value.trim() === '') return null;
    if (typeof value === 'string') {
      try { return canonicalValue(JSON.parse(value)); } catch { return value; }
    }
    return canonicalValue(value);
  }
  if (targetType.includes('timestamp') || targetType === 'date') return normalizeTimestamp(value);
  if (['character varying', 'character', 'text'].includes(targetType) && ['int', 'integer', 'bigint', 'smallint', 'tinyint', 'mediumint'].includes(sourceType)) return String(value);
  if (sourceType === 'char' && typeof value === 'string') return value.trimEnd();
  return canonicalValue(value);
}

export function digestMappedRows(rows, columns, side) {
  const digest = createHash('sha256');
  for (const row of rows) {
    const values = columns.map((column) => {
      const value = row[column.name] ?? row[column.name.toUpperCase()] ?? row[column.name.toLowerCase()];
      return canonicalMappedValue(value, { ...column, table: column.table || '', side });
    });
    const encoded = JSON.stringify(values);
    digest.update(`${encoded.length}:`);
    digest.update(encoded);
  }
  return digest.digest('hex');
}

export function sanitizeImportValue(table, column, value) {
  if (RETIRED_COLUMNS.has(`${table}.${column.name}`)) return null;
  if (value === null || value === undefined) return null;
  const targetType = String(column.target?.dataType || '').toLowerCase();
  if (!['json', 'jsonb'].includes(targetType) || typeof value !== 'string') return value;
  if (value.trim() === '') return null;
  try {
    JSON.parse(value);
  } catch {
    throw new Error(`Invalid JSON source value for ${table}.${column.name}`);
  }
  return value;
}

export function sourceConfig() {
  const required = ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASS'];
  const missing = required.filter((name) => process.env[name] === undefined);
  if (missing.length > 0) throw new Error(`Missing read-only source configuration: ${missing.join(', ')}`);
  if (process.env.READ_ONLY_LIVE_DB_CONFIRM !== 'YES') throw new Error('Set READ_ONLY_LIVE_DB_CONFIRM=YES to authorize read-only source reads');
  return {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    charset: 'utf8mb4',
    connectTimeout: 10_000,
    dateStrings: true,
  };
}

function targetConfig() {
  if (process.env.POSTGRES_PARITY_CONFIRM !== 'YES') throw new Error('Set POSTGRES_PARITY_CONFIRM=YES to authorize the disposable PostgreSQL import');
  return validateDisposablePostgresUrl(process.env.PARITY_POSTGRES_URL);
}

export async function mysqlTables(connection) {
  const [rows] = await connection.query("SHOW FULL TABLES WHERE Table_type = 'BASE TABLE'");
  return rows.map((row) => String(Object.values(row)[0]));
}

async function mysqlColumns(connection, table) {
  const [rows] = await connection.query(
    `SELECT column_name, ordinal_position, data_type, column_key FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = ? ORDER BY ordinal_position`,
    [table],
  );
  return rows.map((row) => ({
    name: String(field(row, 'column_name')),
    ordinal: Number(field(row, 'ordinal_position')),
    dataType: String(field(row, 'data_type')).toLowerCase(),
    key: String(field(row, 'column_key')),
  }));
}

export async function pgSchema(client) {
  const { rows: tables } = await client.query("SELECT table_name FROM information_schema.tables WHERE table_schema = current_schema() AND table_type = 'BASE TABLE'");
  const { rows: columns } = await client.query(`
    SELECT table_name, column_name, ordinal_position, data_type, is_nullable, column_default
      FROM information_schema.columns
     WHERE table_schema = current_schema()
     ORDER BY table_name, ordinal_position
  `);
  const names = tables.map((row) => String(row.table_name));
  const byTable = new Map();
  for (const row of columns) {
    const table = String(row.table_name);
    if (!byTable.has(table)) byTable.set(table, []);
    byTable.get(table).push({
      name: String(row.column_name),
      ordinal: Number(row.ordinal_position),
      dataType: String(row.data_type),
      nullable: String(row.is_nullable),
      default: row.column_default,
    });
  }
  return { names, byTable };
}

export async function pgForeignKeys(client) {
  const { rows } = await client.query(`
    SELECT tc.table_name AS table_name, kcu.column_name AS column_name,
           ccu.table_name AS referenced_table_name, ccu.column_name AS referenced_column_name
      FROM information_schema.table_constraints AS tc
      JOIN information_schema.key_column_usage AS kcu
        ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
      JOIN information_schema.constraint_column_usage AS ccu
        ON ccu.constraint_name = tc.constraint_name AND ccu.table_schema = tc.table_schema
     WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_schema = current_schema()
     ORDER BY tc.table_name, tc.constraint_name
  `);
  return rows.map((row) => ({ table: row.table_name, column: row.column_name, referencedTable: row.referenced_table_name, referencedColumn: row.referenced_column_name }));
}

export function topologicalOrder(tables, foreignKeys, ignoredKeys = []) {
  const tableSet = new Set(tables);
  const ignored = new Set(ignoredKeys.map((key) => `${key.table}.${key.column}->${key.referencedTable}.${key.referencedColumn}`));
  const dependencies = new Map(tables.map((table) => [table, new Set()]));
  for (const key of foreignKeys) {
    if (ignored.has(`${key.table}.${key.column}->${key.referencedTable}.${key.referencedColumn}`)) continue;
    if (tableSet.has(key.table) && tableSet.has(key.referencedTable) && key.table !== key.referencedTable) dependencies.get(key.table).add(key.referencedTable);
  }
  const result = [];
  while (dependencies.size > 0) {
    const ready = [...dependencies.entries()].filter(([, deps]) => deps.size === 0).map(([table]) => table).sort();
    if (ready.length === 0) throw new Error(`PostgreSQL target has a foreign-key cycle among: ${[...dependencies.keys()].join(', ')}`);
    for (const table of ready) {
      result.push(table);
      dependencies.delete(table);
      for (const deps of dependencies.values()) deps.delete(table);
    }
  }
  return result;
}

async function sourceRows(connection, table, columns) {
  const keys = columns.filter((column) => column.key === 'PRI').map((column) => quoteMysql(column.name));
  const order = keys.length > 0 ? ` ORDER BY ${keys.join(', ')}` : '';
  const [rows] = await connection.query(`SELECT * FROM ${quoteMysql(table)}${order}`);
  return rows;
}

async function targetRows(client, table, columns) {
  const names = columns.map((column) => quotePg(column.name)).join(', ');
  const order = columns.some((column) => column.key === 'PRI') ? ` ORDER BY ${columns.filter((column) => column.key === 'PRI').map((column) => quotePg(column.name)).join(', ')}` : '';
  const { rows } = await client.query(`SELECT ${names} FROM ${quotePg(table)}${order}`);
  return rows;
}

async function clearTarget(client, tables) {
  if (tables.length === 0) return;
  await client.query(`TRUNCATE TABLE ${tables.map(quotePg).join(', ')} RESTART IDENTITY CASCADE`);
}

function mappedColumns(table, sourceColumns, targetColumns) {
  const targetByName = new Map(targetColumns.map((column) => [column.name, column]));
  const missing = sourceColumns.filter((column) => !targetByName.has(column.name)).map((column) => column.name);
  if (missing.length > 0) throw new Error(`Target table ${table} is missing source columns: ${missing.join(', ')}`);
  return sourceColumns.map((column) => ({ ...column, target: { ...targetByName.get(column.name), key: column.key } }));
}

function importValue(table, column, row) {
  const value = row[column.name] ?? row[column.name.toUpperCase()] ?? row[column.name.toLowerCase()] ?? null;
  return sanitizeImportValue(table, column, value);
}

async function importTable(client, connection, table, columns) {
  const rows = await sourceRows(connection, table, columns);
  if (rows.length === 0) return 0;
  const names = columns.map((column) => quotePg(column.name)).join(', ');
  const placeholders = columns.map((_, index) => `$${index + 1}`).join(', ');
  const statement = `INSERT INTO ${quotePg(table)} (${names}) VALUES (${placeholders})`;
  for (const row of rows) {
    const values = columns.map((column) => column.deferredForeignKey ? null : importValue(table, column, row));
    try {
      await client.query(statement, values);
    } catch (error) {
      const column = columns.find((candidate, index) => {
        const value = values[index];
        return value !== null && value !== undefined && String(error?.message || '').includes(String(value));
      });
      const fieldName = column?.name || 'unknown column';
      throw new Error(`Failed importing ${table}.${fieldName}: ${error?.code || 'database error'}`);
    }
  }
  return rows.length;
}

async function repairDeferredForeignKeys(client, connection, table, columns, keys) {
  if (keys.length === 0) return;
  const primaryKeys = columns.filter((column) => column.key === 'PRI');
  if (primaryKeys.length !== 1) throw new Error(`Cannot repair deferred foreign keys for ${table} without one primary key`);
  const primaryKey = primaryKeys[0];
  const rows = await sourceRows(connection, table, columns);
  for (const row of rows) {
    const primaryValue = importValue(table, primaryKey, row);
    for (const key of keys) {
      const value = importValue(table, columns.find((column) => column.name === key.column), row);
      await client.query(`UPDATE ${quotePg(table)} SET ${quotePg(key.column)} = $1 WHERE ${quotePg(primaryKey.name)} = $2`, [value, primaryValue]);
    }
  }
}

async function sequenceRepair(client, table, columns) {
  const id = columns.find((column) => column.name === 'id');
  if (!id || !['tinyint', 'smallint', 'mediumint', 'int', 'integer', 'bigint'].includes(id.dataType)) return;
  await client.query(`SELECT setval(pg_get_serial_sequence($1, $2), COALESCE(MAX(${quotePg(id.name)}), 1), MAX(${quotePg(id.name)}) IS NOT NULL) FROM ${quotePg(table)}`, [table, id.name]);
}

async function orphanCounts(client, foreignKeys) {
  const results = [];
  for (const key of foreignKeys) {
    const { rows } = await client.query(`SELECT COUNT(*)::int AS count FROM ${quotePg(key.table)} child WHERE child.${quotePg(key.column)} IS NOT NULL AND NOT EXISTS (SELECT 1 FROM ${quotePg(key.referencedTable)} parent WHERE parent.${quotePg(key.referencedColumn)} = child.${quotePg(key.column)})`);
    results.push({ ...key, count: Number(rows[0]?.count || 0) });
  }
  return results;
}

export async function runPass(source, target, sourceSchema, targetSchema, targetForeignKeys, options = {}) {
  const mapped = sourceSchema.names.filter((table) => !EXCLUDED_TABLES.has(table));
  const missingTables = mapped.filter((table) => !targetSchema.names.includes(table));
  if (missingTables.length > 0) throw new Error(`PostgreSQL target is missing mapped tables: ${missingTables.join(', ')}`);
  const columnsByTable = new Map();
  for (const table of mapped) columnsByTable.set(table, mappedColumns(table, await mysqlColumns(source, table), targetSchema.byTable.get(table) || []));
  const deferredForeignKeys = targetForeignKeys.filter((key) => (
    (key.table === 'art_pieces' && key.column === 'current_version_id' && key.referencedTable === 'art_piece_versions' && key.referencedColumn === 'id')
    || (key.table === key.referencedTable && targetSchema.byTable.get(key.table)?.some((column) => column.name === key.column && column.nullable === 'YES'))
  ));
  const order = topologicalOrder(mapped, targetForeignKeys, deferredForeignKeys);
  await target.query('BEGIN');
  try {
    if (typeof options.beforeImport === 'function') await options.beforeImport(target);
    await clearTarget(target, mapped);
    const imported = [];
    for (const table of order) {
      const columns = columnsByTable.get(table);
      const importColumns = deferredForeignKeys.filter((key) => key.table === table).length > 0
        ? columns.map((column) => deferredForeignKeys.some((key) => key.table === table && key.column === column.name) ? { ...column, deferredForeignKey: true } : column)
        : columns;
      const rows = await importTable(target, source, table, importColumns);
      await sequenceRepair(target, table, columns);
      imported.push({ table, rows });
      const abortAfter = Number(process.env.PARITY_ABORT_AFTER_TABLE || 0);
      if (abortAfter > 0 && imported.length >= abortAfter) throw new Error(`Intentional parity abort after ${table}`);
    }
    for (const [table, keys] of new Map(deferredForeignKeys.map((key) => [key.table, deferredForeignKeys.filter((candidate) => candidate.table === key.table)]))) {
      await repairDeferredForeignKeys(target, source, table, columnsByTable.get(table), keys);
    }
    await target.query('COMMIT');
    const reconciliation = [];
    for (const table of mapped) {
      const sourceColumns = columnsByTable.get(table);
      const targetColumns = sourceColumns.map((column) => column.target);
      const sourceValues = await sourceRows(source, table, sourceColumns);
      const targetValues = await targetRows(target, table, targetColumns);
      reconciliation.push({
        table,
        sourceRows: sourceValues.length,
        targetRows: targetValues.length,
        sourceSha256: digestMappedRows(sourceValues, sourceColumns.map((column) => ({ ...column, table })), 'source'),
        targetSha256: digestMappedRows(targetValues, sourceColumns.map((column) => ({ ...column, table })), 'target'),
        binaryColumns: sourceColumns.filter((column) => ['tinyblob', 'blob', 'mediumblob', 'longblob', 'binary', 'varbinary'].includes(column.dataType)).map((column) => column.name),
      });
    }
    const orphans = await orphanCounts(target, targetForeignKeys.filter((key) => mapped.includes(key.table) && mapped.includes(key.referencedTable)));
    const mismatches = reconciliation.filter((row) => row.sourceRows !== row.targetRows || row.sourceSha256 !== row.targetSha256);
    const orphanMismatches = orphans.filter((row) => row.count !== 0);
    return { imported, reconciliation, orphans, mismatches, orphanMismatches };
  } catch (error) {
    await target.query('ROLLBACK').catch(() => undefined);
    throw error;
  }
}

function writeReport(report) {
  const destination = process.env.PARITY_REPORT_FILE;
  if (destination) fs.writeFileSync(destination, `${JSON.stringify(report, null, 2)}\n`, { mode: 0o600 });
}

async function main() {
  const targetIdentity = targetConfig();
  const source = await mysql.createConnection(sourceConfig());
  const target = new Client({ connectionString: targetIdentity.url.toString() });
  try {
    const migrationOutput = execFileSync(process.execPath, ['scripts/migrate-database.mjs'], {
      env: { ...process.env, DATABASE_URL: targetIdentity.url.toString(), DB_DIALECT: 'postgres', NODE_ENV: 'test', POSTGRES_MIGRATION_CONFIRM: 'YES', POSTGRES_DISPOSABLE_CONFIRM: 'YES' },
      encoding: 'utf8',
    });
    await target.connect();
    const sourceNames = await mysqlTables(source);
    const sourceSchema = { names: sourceNames };
    const targetSchema = await pgSchema(target);
    const targetForeignKeys = await pgForeignKeys(target);
    const excludedPresent = [...EXCLUDED_TABLES].filter((table) => sourceNames.includes(table));
    const pass = await runPass(source, target, sourceSchema, targetSchema, targetForeignKeys);
    let replay = null;
    if (process.env.PARITY_REPLAY_CONFIRM === 'YES') replay = await runPass(source, target, sourceSchema, targetSchema, targetForeignKeys);
    const allPass = [pass, replay].filter(Boolean).every((result) => result.mismatches.length === 0 && result.orphanMismatches.length === 0);
    const report = {
      ok: allPass,
      sourceReadOnly: true,
      targetDisposable: true,
      targetDatabase: targetIdentity.database,
      mappedTables: pass.reconciliation.length,
      excludedTables: excludedPresent,
      retiredColumns: [...RETIRED_COLUMNS],
      migrations: migrationOutput.trim().split('\n').at(-1) || null,
      pass,
      replay,
      recovery: 'Use npm run db:postgres:verify against the same disposable target identity; it exercises migration replay, transaction rollback, media roundtrip, and representative API flows.',
    };
    writeReport(report);
    console.log(JSON.stringify({
      ok: report.ok,
      sourceReadOnly: report.sourceReadOnly,
      targetDisposable: report.targetDisposable,
      mappedTables: report.mappedTables,
      excludedTables: report.excludedTables,
      mismatches: pass.mismatches.length,
      orphanMismatches: pass.orphanMismatches.length,
      replay: replay ? { mismatches: replay.mismatches.length, orphanMismatches: replay.orphanMismatches.length } : 'not_requested',
      reportFile: process.env.PARITY_REPORT_FILE || null,
    }, null, 2));
    if (!report.ok) process.exitCode = 1;
  } finally {
    await target.end().catch(() => undefined);
    await source.end();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) await main();

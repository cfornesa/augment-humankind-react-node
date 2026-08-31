import mysql from 'mysql2/promise';

if (process.env.READ_ONLY_LIVE_DB_CONFIRM !== 'YES') {
  throw new Error('Set READ_ONLY_LIVE_DB_CONFIRM=YES to authorize read-only source reads');
}
if (process.env.LOCAL_DB_SYNC_CONFIRM !== 'YES') {
  throw new Error('Set LOCAL_DB_SYNC_CONFIRM=YES to authorize refreshing the local parity database');
}
if (!process.env.LOCAL_DB_SYNC_TABLES || process.env.LOCAL_DB_SYNC_TABLES.trim() === '*') {
  throw new Error('Set LOCAL_DB_SYNC_TABLES to an explicit comma-separated table allowlist; wildcard synchronization is refused');
}

const required = ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASS', 'LOCAL_DB_HOST', 'LOCAL_DB_NAME', 'LOCAL_DB_USER', 'LOCAL_DB_PASS'];
for (const key of required) {
  if (process.env[key] === undefined) throw new Error(`Missing database configuration: ${key}`);
}
if (!['localhost', '127.0.0.1', '::1'].includes(process.env.LOCAL_DB_HOST)) {
  throw new Error('Local parity synchronization is restricted to a loopback target');
}
if (process.env.DB_NAME === process.env.LOCAL_DB_NAME) {
  throw new Error('Local parity synchronization refuses identical source and target database names');
}
if (!/^[A-Za-z0-9_]+$/.test(process.env.LOCAL_DB_NAME)) {
  throw new Error('Local parity synchronization requires a simple local database name');
}

const quote = (value) => `\`${String(value).replaceAll('`', '``')}\``;
const source = await mysql.createConnection({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  connectTimeout: 10_000,
  dateStrings: true,
});
const local = await mysql.createConnection({
  host: process.env.LOCAL_DB_HOST,
  port: Number(process.env.LOCAL_DB_PORT || 3306),
  database: process.env.LOCAL_DB_NAME,
  user: process.env.LOCAL_DB_USER,
  password: process.env.LOCAL_DB_PASS,
  connectTimeout: 10_000,
  dateStrings: true,
});

const excludedTables = new Set([
  'sessions',
  'verification_tokens',
  'accounts',
  'platform_connections',
  'platform_oauth_apps',
  'user_ai_vendor_keys',
  'user_ai_vendor_settings',
  'post_syndications',
]);
const requestedTables = [...new Set(process.env.LOCAL_DB_SYNC_TABLES.split(',').map((table) => table.trim()).filter(Boolean))];
if (requestedTables.length === 0 || requestedTables.some((table) => !/^[A-Za-z0-9_]+$/.test(table))) {
  throw new Error('LOCAL_DB_SYNC_TABLES must contain one or more simple table names');
}

async function tableNames(connection) {
  const [rows] = await connection.query("SHOW FULL TABLES WHERE Table_type = 'BASE TABLE'");
  return rows.map((row) => String(Object.values(row)[0]));
}

async function columns(connection, table) {
  const [rows] = await connection.query(
    `SELECT column_name FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = ? ORDER BY ordinal_position`,
    [table],
  );
  return rows.map((row) => String(row.column_name ?? row.COLUMN_NAME));
}

async function count(connection, table) {
  const [rows] = await connection.query(`SELECT COUNT(*) AS count FROM ${quote(table)}`);
  return Number(rows[0]?.count || 0);
}

let transactionStarted = false;
try {
  const sourceTables = await tableNames(source);
  const localTables = new Set(await tableNames(local));
  const sourceSet = new Set(sourceTables);
  const invalidRequested = requestedTables.filter((table) => !sourceSet.has(table) || excludedTables.has(table));
  if (invalidRequested.length > 0) throw new Error(`Requested tables are unavailable or excluded: ${invalidRequested.join(', ')}`);
  const tables = requestedTables;
  const missing = tables.filter((table) => !localTables.has(table));
  if (missing.length > 0) throw new Error(`Local parity target is missing source tables: ${missing.join(', ')}`);

  await local.query('SET FOREIGN_KEY_CHECKS=0');
  await local.beginTransaction();
  transactionStarted = true;
  const results = [];
  for (const table of tables) {
    const tableColumns = await columns(source, table);
    const [rows] = await source.query(`SELECT * FROM ${quote(table)}`);
    await local.query(`DELETE FROM ${quote(table)}`);
    const columnSql = tableColumns.map(quote).join(', ');
    const placeholders = `(${tableColumns.map(() => '?').join(', ')})`;
    for (let offset = 0; offset < rows.length; offset += 100) {
      const batch = rows.slice(offset, offset + 100);
      await local.query(
        `INSERT INTO ${quote(table)} (${columnSql}) VALUES ${batch.map(() => placeholders).join(', ')}`,
        batch.flatMap((row) => tableColumns.map((column) => row[column] ?? row[column.toUpperCase()] ?? null)),
      );
    }
    results.push({ table, rows: rows.length });
  }
  await local.commit();
  transactionStarted = false;
  await local.query('SET FOREIGN_KEY_CHECKS=1');
  const verified = [];
  for (const result of results) {
    verified.push({ table: result.table, sourceRows: result.rows, localRows: await count(local, result.table) });
  }
  const mismatches = verified.filter((result) => result.sourceRows !== result.localRows);
  console.log(JSON.stringify({
    ok: mismatches.length === 0,
    readOnlySource: true,
    localWrite: true,
    sourceDatabase: process.env.DB_NAME,
    localDatabase: process.env.LOCAL_DB_NAME,
    tables: verified.length,
    rows: verified.reduce((total, result) => total + result.sourceRows, 0),
    mismatches,
  }, null, 2));
  if (mismatches.length > 0) process.exitCode = 1;
} catch (error) {
  if (transactionStarted) await local.rollback().catch(() => undefined);
  await local.query('SET FOREIGN_KEY_CHECKS=1').catch(() => undefined);
  throw error;
} finally {
  await Promise.all([source.end(), local.end()]);
}

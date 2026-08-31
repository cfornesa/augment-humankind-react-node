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
const normalizeValue = (value) => {
  if (value === null || value === undefined) return null;
  if (Buffer.isBuffer(value) || value instanceof Uint8Array) return value;
  if (typeof value === 'object') return JSON.stringify(value);
  return value;
};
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
    `SELECT column_name, data_type, column_key FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = ? ORDER BY ordinal_position`,
    [table],
  );
  return rows.map((row) => ({
    name: String(row.column_name ?? row.COLUMN_NAME),
    dataType: String(row.data_type ?? row.DATA_TYPE).toLowerCase(),
    key: String(row.column_key ?? row.COLUMN_KEY),
  }));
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
    const columnSql = tableColumns.map((column) => quote(column.name)).join(', ');
    const binaryColumns = tableColumns.filter((column) => ['tinyblob', 'blob', 'mediumblob', 'longblob', 'binary', 'varbinary'].includes(column.dataType));
    const primaryColumns = tableColumns.filter((column) => column.key === 'PRI');
    const updatedAtColumn = tableColumns.find((column) => column.name === 'updated_at');
    if (binaryColumns.length > 0 && primaryColumns.length === 0) throw new Error(`Cannot chunk binary synchronization without a primary key: ${table}`);
    for (const row of rows) {
      const rawValueFor = (column) => row[column.name] ?? row[column.name.toUpperCase()] ?? row[column.name.toLowerCase()] ?? null;
      const valueFor = (column) => normalizeValue(rawValueFor(column));
      const insertValues = tableColumns.map((column) => binaryColumns.includes(column) ? null : valueFor(column));
      await local.query(`INSERT INTO ${quote(table)} (${columnSql}) VALUES (${tableColumns.map(() => '?').join(', ')})`, insertValues);
      if (binaryColumns.length === 0) continue;
      const whereSql = primaryColumns.map((column) => `${quote(column.name)} <=> ?`).join(' AND ');
      const whereValues = primaryColumns.map(valueFor);
      for (const column of binaryColumns) {
        const value = rawValueFor(column);
        if (value === null) continue;
        const bytes = Buffer.isBuffer(value) ? value : Buffer.from(value);
        const chunkSize = 1024 * 1024;
        for (let offset = 0; offset < bytes.length; offset += chunkSize) {
          const chunk = bytes.subarray(offset, Math.min(offset + chunkSize, bytes.length));
          const expression = offset === 0 ? '?' : `CONCAT(${quote(column.name)}, ?)`;
          const timestampSql = updatedAtColumn ? `, ${quote(updatedAtColumn.name)} = ?` : '';
          const timestampValue = updatedAtColumn ? rawValueFor(updatedAtColumn) : undefined;
          const timestampValues = updatedAtColumn ? [timestampValue] : [];
          await local.query(`UPDATE ${quote(table)} SET ${quote(column.name)} = ${expression}${timestampSql} WHERE ${whereSql}`, [chunk, ...timestampValues, ...whereValues]);
        }
      }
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

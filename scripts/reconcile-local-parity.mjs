import { createHash } from 'node:crypto';
import mysql from 'mysql2/promise';

if (process.env.READ_ONLY_LIVE_DB_CONFIRM !== 'YES') {
  throw new Error('Set READ_ONLY_LIVE_DB_CONFIRM=YES to authorize read-only source inspection');
}
if (process.env.LOCAL_DB_RECONCILE_CONFIRM !== 'YES') {
  throw new Error('Set LOCAL_DB_RECONCILE_CONFIRM=YES to authorize local reconciliation reads');
}

const sourceKeys = ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASS'];
const localKeys = ['LOCAL_DB_HOST', 'LOCAL_DB_NAME', 'LOCAL_DB_USER', 'LOCAL_DB_PASS'];
for (const key of [...sourceKeys, ...localKeys]) {
  if (process.env[key] === undefined) throw new Error(`Missing database configuration: ${key}`);
}
if (!['localhost', '127.0.0.1', '::1'].includes(process.env.LOCAL_DB_HOST)) {
  throw new Error('Local reconciliation writes no data and is restricted to a loopback local target');
}

const identifier = (value) => `\`${String(value).replaceAll('`', '``')}\``;
const sourceConfig = {
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  connectTimeout: 10_000,
  dateStrings: true,
};
const localConfig = {
  host: process.env.LOCAL_DB_HOST,
  port: Number(process.env.LOCAL_DB_PORT || 3306),
  database: process.env.LOCAL_DB_NAME,
  user: process.env.LOCAL_DB_USER,
  password: process.env.LOCAL_DB_PASS,
  connectTimeout: 10_000,
  dateStrings: true,
};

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
// Local-only columns are additive rewrite concerns. They must be explicit so
// parity checks cannot accidentally hide an unrelated schema divergence.
const approvedLocalColumns = new Map([
  ['media_files', new Set(['owner_user_id'])],
]);
const approvedLocalForeignKeys = new Set(['media_files_owner_user_id_fk']);
const binaryTypes = new Set(['binary', 'varbinary', 'tinyblob', 'blob', 'mediumblob', 'longblob']);
const field = (row, name) => row[name] ?? row[name.toUpperCase()] ?? row[name.toLowerCase()];

async function schema(connection) {
  const [tables] = await connection.query("SHOW FULL TABLES WHERE Table_type = 'BASE TABLE'");
  const names = tables.map((row) => String(Object.values(row)[0]));
  const [columns] = await connection.query(`
    SELECT table_name, column_name, ordinal_position, data_type, column_type,
           is_nullable, column_key, extra
      FROM information_schema.columns
     WHERE table_schema = DATABASE()
     ORDER BY table_name, ordinal_position`);
  const byTable = new Map();
  for (const row of columns) {
    const table = String(field(row, 'table_name'));
    if (!byTable.has(table)) byTable.set(table, []);
    byTable.get(table).push({
      name: String(field(row, 'column_name')),
      ordinal: Number(field(row, 'ordinal_position')),
      dataType: String(field(row, 'data_type')),
      columnType: String(field(row, 'column_type')),
      nullable: String(field(row, 'is_nullable')),
      key: String(field(row, 'column_key')),
      extra: String(field(row, 'extra')),
    });
  }
  return { names, byTable };
}

function columnDifferences(sourceColumns, localColumns) {
  const sourceByName = new Map((sourceColumns || []).map((column) => [column.name, column]));
  const localByName = new Map((localColumns || []).map((column) => [column.name, column]));
  const missing = [...sourceByName.keys()].filter((name) => !localByName.has(name));
  const extra = [...localByName.keys()].filter((name) => !sourceByName.has(name));
  const changed = [];
  const comparableColumn = (column) => {
    const columnType = column.columnType.toLowerCase()
      .replace(/\b(tinyint|smallint|mediumint|int|bigint)\(\d+\)/gu, '$1');
    const extra = column.extra.toLowerCase()
      .replace(/default_generated\s*/gu, '')
      .replaceAll('current_timestamp()', 'current_timestamp');
    return { dataType: column.dataType.toLowerCase(), columnType, nullable: column.nullable, key: column.key, extra };
  };
  for (const name of sourceByName.keys()) {
    if (!localByName.has(name)) continue;
    const source = sourceByName.get(name);
    const local = localByName.get(name);
    if (JSON.stringify(comparableColumn(source)) !== JSON.stringify(comparableColumn(local))) {
      changed.push({ name, source, local });
    }
  }
  return { missing, extra, changed };
}

async function rowCount(connection, table) {
  const [rows] = await connection.query(`SELECT COUNT(*) AS count FROM ${identifier(table)}`);
  return Number(rows[0]?.count || 0);
}

async function foreignKeys(connection) {
  const [rows] = await connection.query(`
    SELECT table_name, column_name, constraint_name, referenced_table_name,
           referenced_column_name
      FROM information_schema.key_column_usage
     WHERE table_schema = DATABASE() AND referenced_table_name IS NOT NULL
     ORDER BY table_name, constraint_name, ordinal_position
  `);
  return rows.map((row) => {
    const value = row;
    return {
      table: String(field(value, 'table_name')),
      column: String(field(value, 'column_name')),
      constraint: String(field(value, 'constraint_name')),
      referencedTable: String(field(value, 'referenced_table_name')),
      referencedColumn: String(field(value, 'referenced_column_name')),
    };
  });
}

function canonicalValue(value) {
  if (Buffer.isBuffer(value)) return { type: 'buffer', base64: value.toString('base64') };
  if (value instanceof Uint8Array) return { type: 'buffer', base64: Buffer.from(value).toString('base64') };
  if (value === null || value === undefined) return null;
  if (typeof value === 'bigint') return `${value}n`;
  if (typeof value === 'object') return JSON.stringify(value);
  return value;
}

function sortForeignKeys(keys) {
  return [...keys].sort((left, right) => JSON.stringify(left).localeCompare(JSON.stringify(right)));
}

async function contentDigest(connection, table, tableColumns) {
  const primaryColumns = tableColumns.filter((column) => column.key === 'PRI').map((column) => identifier(column.name));
  const orderBy = primaryColumns.length > 0 ? ` ORDER BY ${primaryColumns.join(', ')}` : '';
  const [rows] = await connection.query(`SELECT * FROM ${identifier(table)}${orderBy}`);
  const digest = createHash('sha256');
  for (const row of rows) {
    const values = tableColumns.map((column) => canonicalValue(row[column.name] ?? row[column.name.toUpperCase()] ?? row[column.name.toLowerCase()]));
    const encoded = JSON.stringify(values);
    digest.update(`${encoded.length}:`);
    digest.update(encoded);
  }
  return { rows: rows.length, sha256: digest.digest('hex') };
}

async function binaryDigest(connection, table, column) {
  const [rows] = await connection.query(`SELECT ${identifier(column.name)} AS value FROM ${identifier(table)}`);
  const digest = createHash('sha256');
  let bytes = 0;
  let values = 0;
  for (const row of rows) {
    const value = row.value;
    if (value === null || value === undefined) continue;
    const buffer = Buffer.isBuffer(value) ? value : Buffer.from(String(value));
    digest.update(Buffer.from(`${buffer.length}:`));
    digest.update(buffer);
    values += 1;
    bytes += buffer.length;
  }
  return { values, bytes, sha256: digest.digest('hex') };
}

const source = await mysql.createConnection(sourceConfig);
const local = await mysql.createConnection(localConfig);
try {
  const [sourceIdentity] = await source.query('SELECT DATABASE() AS database_name, VERSION() AS mysql_version');
  const [localIdentity] = await local.query('SELECT DATABASE() AS database_name, VERSION() AS mysql_version');
  const sourceSchema = await schema(source);
  const localSchema = await schema(local);
  const sourceForeignKeys = await foreignKeys(source);
  const localForeignKeys = await foreignKeys(local);
  const sourceNames = new Set(sourceSchema.names);
  const localNames = new Set(localSchema.names);
  const comparableTables = sourceSchema.names.filter((name) => !excludedTables.has(name) && localNames.has(name));
  const missingTables = sourceSchema.names.filter((name) => !excludedTables.has(name) && !localNames.has(name));
  const presentSensitiveTables = [...excludedTables].filter((name) => sourceNames.has(name) && localNames.has(name));
  const missingSensitiveTables = [...excludedTables].filter((name) => sourceNames.has(name) && !localNames.has(name));
  const allowedLocalTables = new Set(['rewrite_schema_migrations', 'rewrite_rate_limits']);
  const extraTables = localSchema.names.filter((name) => !sourceNames.has(name) && !allowedLocalTables.has(name));
  const tables = [];
  for (const table of comparableTables) {
    const columns = columnDifferences(sourceSchema.byTable.get(table), localSchema.byTable.get(table));
    const approvedColumns = approvedLocalColumns.get(table) || new Set();
    columns.extra = columns.extra.filter((name) => !approvedColumns.has(name));
    const sourceRows = await rowCount(source, table);
    const localRows = await rowCount(local, table);
    const sourceContent = await contentDigest(source, table, sourceSchema.byTable.get(table) || []);
    const localContent = await contentDigest(local, table, sourceSchema.byTable.get(table) || []);
    tables.push({ table, columns, sourceRows, localRows, sourceContent, localContent });
  }
  const media = [];
  for (const table of comparableTables) {
    const binaryColumns = (sourceSchema.byTable.get(table) || []).filter((column) => binaryTypes.has(column.dataType));
    for (const column of binaryColumns) {
      if (!(localSchema.byTable.get(table) || []).some((candidate) => candidate.name === column.name && binaryTypes.has(candidate.dataType))) continue;
      media.push({ table, column: column.name, source: await binaryDigest(source, table, column), local: await binaryDigest(local, table, column) });
    }
  }
  const rowMismatches = tables.filter((entry) => entry.sourceRows !== entry.localRows).map(({ table, sourceRows, localRows }) => ({ table, sourceRows, localRows }));
  const contentMismatches = tables.filter((entry) => entry.sourceContent.sha256 !== entry.localContent.sha256 || entry.sourceContent.rows !== entry.localContent.rows).map(({ table, sourceContent, localContent }) => ({ table, sourceContent, localContent }));
  const schemaMismatches = tables.filter((entry) => entry.columns.missing.length || entry.columns.extra.length || entry.columns.changed.length);
  const mediaMismatches = media.filter((entry) => entry.source.sha256 !== entry.local.sha256 || entry.source.bytes !== entry.local.bytes || entry.source.values !== entry.local.values);
  const comparableForeignKeys = (keys) => keys.filter((key) => !excludedTables.has(key.table) && !excludedTables.has(key.referencedTable));
  const comparableSourceForeignKeys = sortForeignKeys(comparableForeignKeys(sourceForeignKeys));
  const comparableLocalForeignKeys = sortForeignKeys(comparableForeignKeys(localForeignKeys).filter((key) => !approvedLocalForeignKeys.has(key.constraint)));
  const foreignKeyMismatches = JSON.stringify(comparableSourceForeignKeys) === JSON.stringify(comparableLocalForeignKeys) ? [] : [{ source: comparableSourceForeignKeys, local: comparableLocalForeignKeys }];
  console.log(JSON.stringify({
    ok: missingTables.length === 0 && schemaMismatches.length === 0 && rowMismatches.length === 0 && contentMismatches.length === 0 && mediaMismatches.length === 0 && foreignKeyMismatches.length === 0 && extraTables.length === 0,
    readOnly: true,
    source: { identity: sourceIdentity, tableCount: sourceSchema.names.length, excludedTables: [...excludedTables].filter((name) => sourceNames.has(name)) },
    local: { identity: localIdentity, tableCount: localSchema.names.length },
    disposition: { comparableTables: comparableTables.length, missingTables, presentSensitiveTables, missingSensitiveTables, extraTables, approvedLocalColumns: Object.fromEntries([...approvedLocalColumns].map(([table, columns]) => [table, [...columns]])), approvedLocalForeignKeys: [...approvedLocalForeignKeys] } ,
    foreignKeys: { source: comparableSourceForeignKeys, local: comparableLocalForeignKeys },
    tables,
    media,
    mismatches: { schema: schemaMismatches, rows: rowMismatches, content: contentMismatches, foreignKeys: foreignKeyMismatches, media: mediaMismatches },
  }, null, 2));
  if (missingTables.length || schemaMismatches.length || rowMismatches.length || contentMismatches.length || foreignKeyMismatches.length || mediaMismatches.length) process.exitCode = 1;
} finally {
  await Promise.all([source.end(), local.end()]);
}

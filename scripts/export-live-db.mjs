import fs from 'node:fs/promises';
import mysql from 'mysql2/promise';

const outputFile = process.env.LIVE_DB_EXPORT_FILE;
const required = ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASS'];
if (process.env.READ_ONLY_LIVE_DB_CONFIRM !== 'YES') {
  throw new Error('Set READ_ONLY_LIVE_DB_CONFIRM=YES to authorize a read-only live export');
}
if (!outputFile || required.some((key) => process.env[key] === undefined)) {
  throw new Error('LIVE_DB_EXPORT_FILE and DB_HOST/DB_NAME/DB_USER/DB_PASS are required');
}

const excludedTables = new Set([
  'sessions',
  'verification_tokens',
  'accounts',
  'platform_connections',
  'platform_oauth_apps',
  'user_ai_vendor_keys',
  'user_ai_vendor_settings',
  'post_syndications',
  // Rewrite-local bookkeeping is not part of the legacy source export.
  'rewrite_schema_migrations',
  'rewrite_rate_limits',
]);

const retiredColumns = new Set([
  'forms.encrypted_recaptcha_secret',
  'art_piece_versions.attempt_sequence_token',
  'site_theme_snapshots.attempt_sequence_token',
]);

const quoteIdentifier = (value) => `\`${String(value).replaceAll('`', '``')}\``;
const quoteValue = (value) => {
  if (value === null) return 'NULL';
  if (Buffer.isBuffer(value)) return `X'${value.toString('hex')}'`;
  if (typeof value === 'number' || typeof value === 'bigint') return String(value);
  if (value instanceof Date) return `'${value.toISOString().slice(0, 19).replace('T', ' ')}'`;
  // mysql2 can parse JSON-like columns as objects. String(object) would
  // produce [object Object] and violate a JSON_VALID check on import.
  if (typeof value === 'object') return quoteValue(JSON.stringify(value));
  return `'${String(value).replaceAll('\\', '\\\\').replaceAll("'", "\\'").replaceAll('\0', '\\0')}'`;
};

const connection = await mysql.createConnection({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  charset: 'utf8mb4',
  dateStrings: false,
});

try {
  const [tables] = await connection.query(
    "SHOW FULL TABLES WHERE Table_type = 'BASE TABLE'",
  );
  const tableNames = tables
    .map((row) => Object.values(row)[0])
    .filter((name) => !excludedTables.has(name));
  const chunks = [
    '-- Sanitized local rewrite export; generated from the live source using read-only SELECT/SHOW queries.',
    'SET FOREIGN_KEY_CHECKS=0;',
    'SET SQL_MODE="NO_AUTO_VALUE_ON_ZERO";',
  ];

  for (const tableName of tableNames) {
    const identifier = quoteIdentifier(tableName);
    const [definitionRows] = await connection.query(`SHOW CREATE TABLE ${identifier}`);
    const createStatement = definitionRows[0]['Create Table'];
    chunks.push(`DROP TABLE IF EXISTS ${identifier};`, `${createStatement};`);
    const [rows] = await connection.query(`SELECT * FROM ${identifier}`);
    if (rows.length === 0) continue;
    const columns = Object.keys(rows[0]).map(quoteIdentifier).join(', ');
    const columnsInOrder = Object.keys(rows[0]);
    const values = rows.map((row) => `(${columnsInOrder.map((column) => retiredColumns.has(`${tableName}.${column}`) ? 'NULL' : quoteValue(row[column])).join(', ')})`);
    for (let index = 0; index < values.length; index += 100) {
      chunks.push(`INSERT INTO ${identifier} (${columns}) VALUES\n${values.slice(index, index + 100).join(',\n')};`);
    }
  }

  chunks.push('SET FOREIGN_KEY_CHECKS=1;');
  await fs.writeFile(outputFile, `${chunks.join('\n\n')}\n`, { mode: 0o600 });
  console.log(`sanitized export complete: ${tableNames.length} tables`);
} finally {
  await connection.end();
}

import mysql from 'mysql2/promise';

if (process.env.LOCAL_DB_RECOVERY_CONFIRM !== 'YES') {
  console.error('Refusing recovery verification: set LOCAL_DB_RECOVERY_CONFIRM=YES explicitly.');
  process.exit(2);
}

const required = ['LOCAL_DB_HOST', 'LOCAL_DB_NAME', 'LOCAL_DB_USER', 'LOCAL_DB_PASS'];
const missing = required.filter((name) => process.env[name] === undefined);
if (missing.length > 0) {
  console.error(`Missing local database configuration: ${missing.join(', ')}`);
  process.exit(2);
}
if (!['localhost', '127.0.0.1', '::1'].includes(process.env.LOCAL_DB_HOST)) {
  throw new Error('Recovery verification is restricted to a loopback local database host');
}

const base = process.env.LOCAL_DB_NAME;
const source = process.env.RECOVERY_DB_NAME || `${base}_test`;
if (!/^[A-Za-z0-9_]+$/.test(source) || !source.endsWith('_test') || source === process.env.DB_NAME) {
  throw new Error('Recovery verification is restricted to a disposable local *_test database');
}

const quote = (value) => `\`${String(value).replaceAll('`', '``')}\``;
const connection = await mysql.createConnection({
  host: process.env.LOCAL_DB_HOST,
  port: Number(process.env.LOCAL_DB_PORT || 3306),
  user: process.env.LOCAL_DB_USER,
  password: process.env.LOCAL_DB_PASS,
  database: source,
  connectTimeout: 10_000,
});

const probe = '__codex_recovery_probe';
const backup = '__codex_recovery_backup';
const imported = '__codex_recovery_import';
try {
  // Temporary tables require no CREATE/DROP DATABASE grant and disappear when
  // this connection closes. This keeps recovery verification within the
  // disposable test database while exercising the same rollback boundary.
  await connection.query(`CREATE TEMPORARY TABLE ${quote(probe)} (id INT PRIMARY KEY, marker VARCHAR(64) NOT NULL)`);
  await connection.query(`CREATE TEMPORARY TABLE ${quote(backup)} LIKE ${quote(probe)}`);
  await connection.query(`CREATE TEMPORARY TABLE ${quote(imported)} (source_key VARCHAR(64) PRIMARY KEY, marker VARCHAR(64) NOT NULL)`);
  await connection.query(`INSERT INTO ${quote(probe)} (id, marker) VALUES (1, 'before-backup')`);
  await connection.query(`INSERT INTO ${quote(backup)} SELECT * FROM ${quote(probe)}`);

  await connection.beginTransaction();
  await connection.query(`UPDATE ${quote(probe)} SET marker = 'interrupted-write' WHERE id = 1`);
  await connection.rollback();
  const [rolledBack] = await connection.query(`SELECT marker FROM ${quote(probe)} WHERE id = 1`);
  if (rolledBack[0]?.marker !== 'before-backup') throw new Error('Transaction rollback verification failed');

  await connection.query(`DELETE FROM ${quote(probe)}`);
  await connection.query(`INSERT INTO ${quote(probe)} SELECT * FROM ${quote(backup)}`);
  const [restored] = await connection.query(`SELECT marker FROM ${quote(probe)} WHERE id = 1`);
  if (restored[0]?.marker !== 'before-backup') throw new Error('Probe restore verification failed');

  await connection.beginTransaction();
  await connection.query(`INSERT INTO ${quote(imported)} (source_key, marker) VALUES (?, ?), (?, ?)`, ['legacy-1', 'first-batch', 'legacy-2', 'first-batch']);
  await connection.rollback();
  await connection.query(`INSERT INTO ${quote(imported)} (source_key, marker) VALUES (?, ?), (?, ?) ON DUPLICATE KEY UPDATE marker = VALUES(marker)`, ['legacy-1', 'resumed-batch', 'legacy-2', 'resumed-batch']);
  await connection.query(`INSERT INTO ${quote(imported)} (source_key, marker) VALUES (?, ?), (?, ?) ON DUPLICATE KEY UPDATE marker = VALUES(marker)`, ['legacy-1', 'resumed-batch', 'legacy-2', 'resumed-batch']);
  const [importRows] = await connection.query(`SELECT source_key, marker FROM ${quote(imported)} ORDER BY source_key`);
  if (importRows.length !== 2 || importRows.some((row) => row.marker !== 'resumed-batch')) throw new Error('Interrupted import was not idempotently resumed');

  console.log(JSON.stringify({ ok: true, readOnly: false, source, backupMode: 'temporary-table', rollback: 'passed', restore: 'passed', interruptedImport: 'rolled-back-and-resumed', idempotentImport: 'passed', cleaned: 'connection-scoped' }));
} finally {
  await connection.end();
}

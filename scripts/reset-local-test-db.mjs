import mysql from 'mysql2/promise';

if (process.env.LOCAL_DB_RESET_CONFIRM !== 'YES') throw new Error('Set LOCAL_DB_RESET_CONFIRM=YES to authorize resetting the local test database');
const required = ['LOCAL_DB_HOST', 'LOCAL_DB_NAME', 'LOCAL_DB_USER', 'LOCAL_DB_PASS'];
const missing = required.filter((name) => process.env[name] === undefined);
if (missing.length > 0) throw new Error(`Missing local database configuration: ${missing.join(', ')}`);
if (!['localhost', '127.0.0.1', '::1'].includes(process.env.LOCAL_DB_HOST)) throw new Error('Reset is restricted to a loopback local database host');

const source = process.env.LOCAL_DB_NAME;
const target = `${source}_test`;
if (!/^[A-Za-z0-9_]+$/.test(source) || !target.endsWith('_test') || target === process.env.DB_NAME) throw new Error('Reset is restricted to a disposable local *_test database');

const identifier = (value) => `\`${value.replaceAll('`', '``')}\``;
const sourceDb = identifier(source);
const targetDb = identifier(target);
const connection = await mysql.createConnection({
  host: process.env.LOCAL_DB_HOST,
  port: Number(process.env.LOCAL_DB_PORT || 3306),
  user: process.env.LOCAL_DB_USER,
  password: process.env.LOCAL_DB_PASS,
  connectTimeout: 10_000,
});

try {
  const [sourceTables] = await connection.query(
    `SHOW FULL TABLES FROM ${sourceDb} WHERE Table_type = 'BASE TABLE'`,
  );
  const [targetTables] = await connection.query(
    `SHOW FULL TABLES FROM ${targetDb} WHERE Table_type = 'BASE TABLE'`,
  );
  await connection.query('SET FOREIGN_KEY_CHECKS=0');
  for (const row of targetTables) {
    await connection.query(`DROP TABLE ${targetDb}.${identifier(Object.values(row)[0])}`);
  }
  for (const row of sourceTables) {
    const table = Object.values(row)[0];
    const name = identifier(table);
    await connection.query(`CREATE TABLE ${targetDb}.${name} LIKE ${sourceDb}.${name}`);
    await connection.query(`INSERT INTO ${targetDb}.${name} SELECT * FROM ${sourceDb}.${name}`);
  }
  await connection.query('SET FOREIGN_KEY_CHECKS=1');
  console.log(JSON.stringify({ reset: true, source, target, tables: sourceTables.length }));
} finally {
  await connection.end();
}

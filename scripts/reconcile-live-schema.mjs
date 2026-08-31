import mysql from 'mysql2/promise';

if (process.env.READ_ONLY_LIVE_DB_CONFIRM !== 'YES') {
  console.error('Refusing database inspection: set READ_ONLY_LIVE_DB_CONFIRM=YES explicitly.');
  process.exit(2);
}

const required = ['DB_HOST', 'DB_USER', 'DB_PASS', 'DB_NAME'];
const missing = required.filter((name) => !process.env[name]);
if (missing.length > 0) {
  console.error(`Missing database configuration: ${missing.join(', ')}`);
  process.exit(2);
}

const connection = await mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
  connectTimeout: 10_000,
});

try {
  const [identityRows] = await connection.query(
    'SELECT DATABASE() AS database_name, VERSION() AS mysql_version',
  );
  const [tableRows] = await connection.query(
    `SELECT table_name, engine, table_rows,
      ROUND(data_length / 1024 / 1024, 2) AS data_mb,
      ROUND(index_length / 1024 / 1024, 2) AS index_mb
     FROM information_schema.tables
     WHERE table_schema = DATABASE()
     ORDER BY table_name`,
  );
  const [columnRows] = await connection.query(
    `SELECT COUNT(*) AS column_count
     FROM information_schema.columns
     WHERE table_schema = DATABASE()`,
  );
  const [foreignKeyRows] = await connection.query(
    `SELECT COUNT(*) AS foreign_key_columns
     FROM information_schema.key_column_usage
     WHERE table_schema = DATABASE()
       AND referenced_table_name IS NOT NULL`,
  );

  const counts = [];
  for (const { table_name: tableName } of tableRows) {
    const identifier = String(tableName).replaceAll('`', '``');
    const [rows] = await connection.query(`SELECT COUNT(*) AS row_count FROM \`${identifier}\``);
    counts.push({ table_name: tableName, row_count: Number(rows[0].row_count) });
  }

  console.log(JSON.stringify({
    read_only: true,
    identity: identityRows,
    column_count: Number(columnRows[0].column_count),
    foreign_key_columns: Number(foreignKeyRows[0].foreign_key_columns),
    tables: tableRows,
    exact_row_counts: counts,
  }, null, 2));
} finally {
  await connection.end();
}

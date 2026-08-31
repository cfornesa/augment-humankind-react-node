import mysql from 'mysql2/promise';

const required = ['LOCAL_DB_HOST', 'LOCAL_DB_NAME', 'LOCAL_DB_USER', 'LOCAL_DB_PASS'];
const missing = required.filter((name) => process.env[name] === undefined);
if (missing.length > 0) {
  console.error(`Missing local database configuration: ${missing.join(', ')}`);
  process.exit(2);
}

const connection = await mysql.createConnection({
  host: process.env.LOCAL_DB_HOST,
  database: process.env.LOCAL_DB_NAME,
  user: process.env.LOCAL_DB_USER,
  password: process.env.LOCAL_DB_PASS,
  port: Number(process.env.LOCAL_DB_PORT || 3306),
  connectTimeout: 10_000,
});

try {
  const [rows] = await connection.query(
    'SELECT 1 AS connection_ok, DATABASE() AS database_name, VERSION() AS mysql_version',
  );
  console.log(JSON.stringify({ local: true, identity: rows }, null, 2));
} finally {
  await connection.end();
}

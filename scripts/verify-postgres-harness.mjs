import { randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import pg from 'pg';
import { createPostgresPool } from '../apps/api/src/postgres-compat.ts';

const dbName = process.env.POSTGRES_TEST_DB_NAME || 'augment_pg_harness_test';
const dbHost = process.env.DB_HOST || 'localhost';
const dbPort = Number(process.env.DB_PORT || 5432);
const dbUser = process.env.DB_USER || process.env.USER || 'postgres';
const dbPass = process.env.DB_PASS || '';

// Fail-closed target-identity guard
if (!['localhost', '127.0.0.1', '::1'].includes(dbHost)) {
  throw new Error('PostgreSQL verification harness is restricted to local disposable targets');
}
if (!/test|dev|disposable|sandbox/i.test(dbName)) {
  throw new Error('PostgreSQL verification harness requires a test/disposable database name');
}

// 1. Create fresh disposable database
const adminClient = new pg.Client({ host: dbHost, port: dbPort, user: dbUser, password: dbPass, database: 'postgres' });
await adminClient.connect();
try {
  await adminClient.query(`DROP DATABASE IF EXISTS "${dbName}"`);
  await adminClient.query(`CREATE DATABASE "${dbName}"`);
} finally {
  await adminClient.end();
}

const dbUrl = `postgresql://${dbUser}:${dbPass}@${dbHost}:${dbPort}/${dbName}`;

// 2. Run migrations via migrate-database.mjs
const migrateOutput = execFileSync('node', ['scripts/migrate-database.mjs'], {
  env: { ...process.env, DATABASE_URL: dbUrl, POSTGRES_MIGRATION_CONFIRM: 'YES', POSTGRES_DISPOSABLE_CONFIRM: 'YES' },
  encoding: 'utf8',
});
const migrationResult = JSON.parse(migrateOutput.trim());
if (!migrationResult.ok || migrationResult.migrations.length < 5) {
  throw new Error('Migration failed or incomplete');
}

// 3. Replay migrations to verify idempotency
const replayOutput = execFileSync('node', ['scripts/migrate-database.mjs'], {
  env: { ...process.env, DATABASE_URL: dbUrl, POSTGRES_MIGRATION_CONFIRM: 'YES', POSTGRES_DISPOSABLE_CONFIRM: 'YES' },
  encoding: 'utf8',
});
const replayResult = JSON.parse(replayOutput.trim());
const allAlreadyApplied = replayResult.migrations.every((m) => m.status === 'already_applied');
if (!allAlreadyApplied) {
  throw new Error('Migration replay was not idempotent');
}

// 4. Verify Schema and Data operations
const pool = createPostgresPool(
  { host: dbHost, port: dbPort, database: dbName, user: dbUser, password: dbPass },
  { connectionLimit: 10, connectTimeoutMs: 5000 }
);

try {
  // 4a. Check all 49 tables exist
  const [tablesResult] = await pool.query(
    "SELECT table_name FROM information_schema.tables WHERE table_schema = current_schema() AND table_type = 'BASE TABLE'"
  );
  const existingTables = new Set(tablesResult.map((r) => r.table_name));
  if (existingTables.size < 49) {
    throw new Error(`Expected at least 49 tables, found ${existingTables.size}`);
  }

  // 4b. Metadata queries
  const [colRows] = await pool.query('SHOW COLUMNS FROM users');
  if (!colRows[0] || !colRows[0].Field || !colRows[0].Type) {
    throw new Error('SHOW COLUMNS metadata projection failed');
  }

  const [tblRows] = await pool.query("SHOW TABLES LIKE 'posts'");
  if (!tblRows[0] || tblRows[0].Tables_in_database !== 'posts') {
    throw new Error('SHOW TABLES metadata projection failed');
  }

  // 4c. Real API writes, transactions, composite keys, upserts
  const testUserId = randomUUID();
  await pool.query(
    "INSERT INTO users (id, name, username, email, role, status, created_at, updated_at) VALUES (?, ?, ?, ?, 'admin', 'active', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3))",
    [testUserId, 'Harness Admin', 'harness-admin', 'admin@harness.test']
  );

  // Rate limits upsert
  await pool.query(
    'INSERT INTO rewrite_rate_limits (scope, subject, window_started_at, request_count) VALUES (?, ?, CURRENT_TIMESTAMP(3), 1) ON DUPLICATE KEY UPDATE request_count = rewrite_rate_limits.request_count + 1',
    ['login', '127.0.0.1']
  );
  await pool.query(
    'INSERT INTO rewrite_rate_limits (scope, subject, window_started_at, request_count) VALUES (?, ?, CURRENT_TIMESTAMP(3), 1) ON DUPLICATE KEY UPDATE request_count = rewrite_rate_limits.request_count + 1',
    ['login', '127.0.0.1']
  );
  const [rateLimitRows] = await pool.query(
    'SELECT request_count FROM rewrite_rate_limits WHERE scope = ? AND subject = ?',
    ['login', '127.0.0.1']
  );
  if (Number(rateLimitRows[0]?.request_count) !== 2) {
    throw new Error('Rate limit upsert failed');
  }

  // Binary media storage and retrieval (BYTEA)
  const mediaPayload = Buffer.from('PNG_SAMPLE_BINARY_BYTES_FOR_HARNESS');
  const [, mediaResult] = await pool.query(
    "INSERT INTO media_files (data, mime_type, byte_size, original_name, status, created_at) VALUES (?, ?, ?, ?, 'ready', CURRENT_TIMESTAMP(3))",
    [mediaPayload, 'image/png', mediaPayload.length, 'test.png']
  );
  const insertedMediaId = mediaResult.insertId;
  if (!insertedMediaId) {
    throw new Error('Media insert did not return insertId');
  }
  const [fetchedMedia] = await pool.query(
    'SELECT data, byte_size FROM media_files WHERE id = ?',
    [insertedMediaId]
  );
  const fetchedBytes = Buffer.from(fetchedMedia[0]?.data);
  if (fetchedBytes.toString('hex') !== mediaPayload.toString('hex')) {
    throw new Error('Binary BYTEA roundtrip mismatch');
  }

  // Theme code (table without numeric ID)
  await pool.query(
    'INSERT INTO site_theme_code (theme_name, label, custom_css, is_builtin) VALUES (?, ?, ?, 1) ON DUPLICATE KEY UPDATE custom_css = VALUES(custom_css)',
    ['harness-theme', 'Harness Theme', 'body { color: red; }']
  );
  const [themeRows] = await pool.query('SELECT custom_css FROM site_theme_code WHERE theme_name = ?', ['harness-theme']);
  if (themeRows[0]?.custom_css !== 'body { color: red; }') {
    throw new Error('Theme code upsert/read mismatch');
  }

  // Transaction rollback test
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query('INSERT INTO categories (name, slug) VALUES (?, ?)', ['Rollback Cat', 'rollback-cat']);
    await conn.rollback();
  } finally {
    conn.release();
  }
  const [catRows] = await pool.query("SELECT id FROM categories WHERE slug = 'rollback-cat'");
  if (catRows.length !== 0) {
    throw new Error('Transaction rollback failed; category row persisted');
  }

  // Concurrency check
  const concurrencyRequests = 16;
  const concResults = await Promise.all(
    Array.from({ length: concurrencyRequests }, (_, i) =>
      pool.query('SELECT pg_sleep(0.01) AS done, ? AS req_id, pg_backend_pid() AS pid', [i])
    )
  );
  const uniquePids = new Set(concResults.map(([r]) => r[0].pid));

  console.log(JSON.stringify({
    ok: true,
    dialect: 'postgres',
    database: dbName,
    tablesCount: existingTables.size,
    migrationsApplied: migrationResult.migrations.length,
    idempotentReplay: true,
    metadataQueries: true,
    rateLimitUpsert: true,
    binaryByteaRoundtrip: true,
    themeCodeKey: true,
    transactionRollback: true,
    concurrencyRequests,
    connectionsUsed: uniquePids.size,
  }, null, 2));
} finally {
  await pool.end();
  // Cleanup test database
  const cleanAdmin = new pg.Client({ host: dbHost, port: dbPort, user: dbUser, password: dbPass, database: 'postgres' });
  await cleanAdmin.connect();
  try {
    await cleanAdmin.query(`DROP DATABASE IF EXISTS "${dbName}"`);
  } finally {
    await cleanAdmin.end();
  }
}

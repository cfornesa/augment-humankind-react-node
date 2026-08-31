import { readConfig } from '../apps/api/src/config.ts';
import { createDatabasePool } from '../apps/api/src/database-pool.ts';

const config = readConfig();
if (!config.databaseConfig || !config.databasePool) {
  throw new Error('An explicit MySQL database configuration is required');
}

const requestCount = Number(process.env.DB_CONCURRENCY_REQUESTS || 32);
if (!Number.isInteger(requestCount) || requestCount < 1 || requestCount > 1000) {
  throw new Error('DB_CONCURRENCY_REQUESTS must be an integer from 1 to 1000');
}

const pool = createDatabasePool(config.databaseConfig, config.databasePool);
try {
  const results = await Promise.all(Array.from({ length: requestCount }, (_, index) => pool.query(
    'SELECT SLEEP(0.01) AS completed, ? AS request_id, CONNECTION_ID() AS connection_id',
    [index],
  )));
  const connectionIds = new Set(results.map(([rows]) => rows[0].connection_id));
  console.log(JSON.stringify({
    database: config.databaseConfig.database,
    requests: results.length,
    connectionsUsed: connectionIds.size,
    configuredPerProcess: config.databasePool.connectionLimit,
    queueLimit: config.databasePool.queueLimit,
    readOnly: true,
  }));
} finally {
  await pool.end();
}

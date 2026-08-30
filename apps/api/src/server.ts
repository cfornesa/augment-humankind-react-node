import { createApp } from './app.js';
import { readConfig, startupSummary } from './config.js';
import { PublicReadRepository } from './database.js';
import { createDatabasePool, probeDatabase } from './database-pool.js';

const config = readConfig();
const port = config.port;
const pool = config.databaseConfig ? createDatabasePool(config.databaseConfig, config.databasePool) : undefined;
const publicReadRepository = pool ? new PublicReadRepository(pool) : undefined;
const app = createApp(
  config,
  pool ? () => probeDatabase(pool) : undefined,
  publicReadRepository,
  publicReadRepository,
);

app.listen(port, () => {
  console.log(`API listening: ${startupSummary(config)}`);
});

let shutdownStarted = false;

function closeDatabase() {
  if (shutdownStarted) return;
  shutdownStarted = true;
  void pool?.end().catch(() => undefined);
}

process.on('SIGINT', closeDatabase);
process.on('SIGTERM', closeDatabase);

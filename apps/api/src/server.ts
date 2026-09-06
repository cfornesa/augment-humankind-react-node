import { createApp } from './app.js';
import { readConfig, startupSummary } from './config.js';
import { PublicReadRepository } from './database.js';
import { createDatabasePool, probeDatabase } from './database-pool.js';
import { createSmtpMailSender } from './mail.js';

const config = readConfig();
const port = config.port;
const host = config.host || '0.0.0.0';
const pool = config.databaseConfig ? createDatabasePool(config.databaseConfig, config.databasePool) : undefined;
const publicReadRepository = pool ? new PublicReadRepository(pool) : undefined;
const smtpMailSender = config.smtp ? createSmtpMailSender(config.smtp) : undefined;
const app = createApp(
  config,
  pool ? () => probeDatabase(pool) : undefined,
  publicReadRepository,
  publicReadRepository,
  smtpMailSender ? async (message) => smtpMailSender(message) : undefined,
  smtpMailSender ? async (message) => smtpMailSender({ ...message, context: 'contact' }) : undefined,
);

const server = app.listen(port, host, () => {
  console.log(`API listening: ${startupSummary(config, host)}`);
});

let shutdownPromise: Promise<void> | undefined;

async function shutdown(): Promise<void> {
  if (shutdownPromise) return shutdownPromise;

  shutdownPromise = new Promise<void>((resolve) => {
    server.close(() => resolve());
  }).then(async () => {
    await pool?.end();
  }).catch(() => undefined);

  return shutdownPromise;
}

process.on('SIGINT', () => void shutdown());
process.on('SIGTERM', () => void shutdown());

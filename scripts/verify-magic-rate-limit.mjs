import { randomUUID } from 'node:crypto';
import { readConfig } from '../apps/api/src/config.ts';
import { PublicReadRepository } from '../apps/api/src/database.ts';
import { createDatabasePool } from '../apps/api/src/database-pool.ts';

const config = readConfig();
if (config.production || !config.databaseConfig || !config.databasePool) {
  throw new Error('Refusing rate-limit verification outside the configured local database');
}

const pool = createDatabasePool(config.databaseConfig, config.databasePool);
const repository = new PublicReadRepository(pool);
const scope = `verify-magic-${randomUUID()}`;
const subject = 'verify-local-worker';
try {
  const results = await Promise.all(Array.from({ length: 12 }, () => repository.consumeRateLimit(scope, subject, 5, 300_000)));
  const allowed = results.filter((result) => result.allowed).length;
  const limited = results.filter((result) => !result.allowed).length;
  if (allowed !== 5 || limited !== 7) throw new Error(`Unexpected concurrent result: allowed=${allowed}, limited=${limited}`);
  console.log(JSON.stringify({ ok: true, database: config.databaseConfig.database, requests: results.length, allowed, limited, readOnly: false }));
} finally {
  await pool.query('DELETE FROM rewrite_rate_limits WHERE scope = ? AND subject = ?', [scope, subject]);
  await pool.end();
}

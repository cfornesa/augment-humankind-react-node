import mysql, { type Pool } from 'mysql2/promise';
import type { DatabaseConfig } from './config.js';

export type DatabasePoolSettings = {
  connectionLimit: number;
  queueLimit: number;
  connectTimeoutMs: number;
  idleTimeoutMs: number;
};

const defaultDatabasePoolSettings: DatabasePoolSettings = {
  connectionLimit: 10,
  queueLimit: 0,
  connectTimeoutMs: 10_000,
  idleTimeoutMs: 60_000,
};

export function databasePoolOptions(config: DatabaseConfig, settings: DatabasePoolSettings = defaultDatabasePoolSettings) {
  return {
    host: config.host,
    port: config.port,
    database: config.database,
    user: config.user,
    password: config.password,
    waitForConnections: true,
    connectionLimit: settings.connectionLimit,
    queueLimit: settings.queueLimit,
    connectTimeout: settings.connectTimeoutMs,
    maxIdle: settings.connectionLimit,
    idleTimeout: settings.idleTimeoutMs,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
  };
}

export function createDatabasePool(config: DatabaseConfig, settings: DatabasePoolSettings = defaultDatabasePoolSettings): Pool {
  return mysql.createPool(databasePoolOptions(config, settings));
}

export async function probeDatabase(pool: Pick<Pool, 'query'>): Promise<void> {
  await pool.query('SELECT 1');
}

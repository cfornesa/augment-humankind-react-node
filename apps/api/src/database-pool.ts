import mysql, { type Pool as MysqlPool } from 'mysql2/promise';
import type { DatabaseConfig } from './config.js';
import { createPostgresPool, type CompatPool } from './postgres-compat.js';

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

export type DatabasePool = MysqlPool | CompatPool;
export type DatabaseClient = {
  query: (...args: any[]) => Promise<any>;
  beginTransaction: () => Promise<void>;
  commit: () => Promise<void>;
  rollback: () => Promise<void>;
  release: () => void;
};

export function createDatabasePool(config: DatabaseConfig, settings: DatabasePoolSettings = defaultDatabasePoolSettings): DatabasePool {
  if (config.dialect === 'postgres') return createPostgresPool(config, settings);
  return mysql.createPool(databasePoolOptions(config, settings));
}

export async function probeDatabase(pool: Pick<DatabasePool, 'query'>): Promise<void> {
  await pool.query('SELECT 1');
}

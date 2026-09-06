import { z } from 'zod';

const environmentSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65_535).default(3001),
  HOST: z.string().trim().min(1).default('0.0.0.0'),
  JSON_BODY_LIMIT: z.string().trim().min(1).default('1mb'),
  WEB_DIST_DIR: z.string().trim().min(1).optional(),
  REWRITE_DATABASE_URL: z.string().trim().min(1).optional(),
  DATABASE_URL: z.string().trim().min(1).optional(),
  DB_DIALECT: z.enum(['mysql', 'postgres']).default('mysql'),
  LOCAL_DB_HOST: z.string().trim().min(1).optional(),
  LOCAL_DB_PORT: z.coerce.number().int().min(1).max(65_535).default(3306),
  LOCAL_DB_NAME: z.string().trim().min(1).optional(),
  LOCAL_DB_USER: z.string().trim().min(1).optional(),
  LOCAL_DB_PASS: z.string().optional(),
  DB_HOST: z.string().trim().min(1).optional(),
  DB_PORT: z.coerce.number().int().min(1).max(65_535).default(3306),
  DB_NAME: z.string().trim().min(1).optional(),
  DB_USER: z.string().trim().min(1).optional(),
  DB_PASS: z.string().optional(),
  DB_POOL_SIZE: z.coerce.number().int().min(1).max(100).default(10),
  DB_POOL_QUEUE_LIMIT: z.coerce.number().int().min(0).max(100_000).default(0),
  DB_CONNECT_TIMEOUT_MS: z.coerce.number().int().min(100).max(120_000).default(10_000),
  DB_IDLE_TIMEOUT_MS: z.coerce.number().int().min(1_000).max(3_600_000).default(60_000),
  DB_WORKER_COUNT: z.coerce.number().int().min(1).max(100).default(1),
  DB_CONNECTION_BUDGET: z.coerce.number().int().min(1).max(10_000).optional(),
  CORS_ALLOWED_ORIGINS: z.string().trim().optional(),
  SESSION_SECRET: z.string().trim().min(32).optional(),
  DEV_AUTH_USER_ID: z.string().trim().min(1).optional(),
  CRON_SECRET: z.string().trim().min(32).optional(),
  AI_SETTINGS_ENCRYPTION_KEY: z.string().trim().optional(),
  PLATFORM_AI_SETTINGS_ENCRYPTION_KEY: z.string().trim().optional(),
  GITHUB_CLIENT_ID: z.string().trim().optional(),
  GOOGLE_CLIENT_ID: z.string().trim().optional(),
  MICROSOFT_CLIENT_ID: z.string().trim().optional(),
  FACEBOOK_CLIENT_ID: z.string().trim().optional(),
  WORDPRESS_COM_CLIENT_ID: z.string().trim().optional(),
  BLOGGER_CLIENT_ID: z.string().trim().optional(),
  LINKEDIN_CLIENT_ID: z.string().trim().optional(),
  INSTAGRAM_CLIENT_ID: z.string().trim().optional(),
  GITHUB_CLIENT_SECRET: z.string().trim().optional(),
  GOOGLE_CLIENT_SECRET: z.string().trim().optional(),
  MICROSOFT_CLIENT_SECRET: z.string().trim().optional(),
  FACEBOOK_CLIENT_SECRET: z.string().trim().optional(),
  WORDPRESS_COM_CLIENT_SECRET: z.string().trim().optional(),
  BLOGGER_CLIENT_SECRET: z.string().trim().optional(),
  LINKEDIN_CLIENT_SECRET: z.string().trim().optional(),
  INSTAGRAM_CLIENT_SECRET: z.string().trim().optional(),
  AI_PROVIDER_ENDPOINT: z.string().url().optional(),
  AI_PROVIDER_API_KEY: z.string().trim().optional(),
  AI_PROVIDER_MODEL: z.string().trim().max(255).optional(),
  ADMIN_EMAILS: z.string().trim().optional(),
  ADMIN_GITHUB_USERNAMES: z.string().trim().optional(),
  SMTP_HOST: z.string().trim().min(1).optional(),
  SMTP_PORT: z.coerce.number().int().min(1).max(65_535).default(465),
  SMTP_USER: z.string().trim().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().trim().email().optional(),
  SMTP_SECURE: z.enum(['true', 'false']).default('true'),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
});

export type DatabaseConfig = {
  dialect?: 'mysql' | 'postgres';
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
  ssl?: boolean;
};

export type AppConfig = {
  port: number;
  host?: string;
  jsonBodyLimit: string;
  webDistDir?: string;
  database: 'configured' | 'not_configured';
  databaseConfig?: DatabaseConfig;
  databasePool?: {
    connectionLimit: number;
    queueLimit: number;
    connectTimeoutMs: number;
    idleTimeoutMs: number;
    workerCount: number;
    connectionBudget?: number;
  };
  sessionSecret?: string;
  devAuthUserId?: string;
  cronSecret?: string;
  aiSettingsEncryptionKey?: string;
  production?: boolean;
  corsAllowedOrigins?: string[];
  oauthClientIds?: Record<string, string>;
  oauthClientSecrets?: Record<string, string>;
  adminEmails?: string[];
  adminGithubUsernames?: string[];
  aiProvider?: { endpoint: string; apiKey: string; model: string };
  smtp?: { host: string; port: number; user?: string; password?: string; from: string; secure: boolean };
};

function parseDatabaseUrl(value: string): DatabaseConfig {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error('Invalid local database URL');
  }
  if (!['mysql:', 'mariadb:', 'postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname || !url.pathname.slice(1)) {
    throw new Error('Invalid local database URL');
  }
  const isPostgres = ['postgres:', 'postgresql:'].includes(url.protocol);
  const port = url.port ? Number(url.port) : (isPostgres ? 5432 : 3306);
  if (!Number.isInteger(port) || port < 1 || port > 65_535) throw new Error('Invalid local database URL');
  const sslMode = url.searchParams.get('sslmode')?.toLowerCase();
  return {
    dialect: isPostgres ? 'postgres' : 'mysql',
    host: url.hostname,
    port,
    database: decodeURIComponent(url.pathname.slice(1)),
    user: url.username ? decodeURIComponent(url.username) : (process.env.USER || 'postgres'),
    password: decodeURIComponent(url.password),
    ...(isPostgres && ['require', 'verify-ca', 'verify-full'].includes(sslMode || '') ? { ssl: true } : {}),
  };
}

export function readConfig(environment: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = environmentSchema.safeParse(environment);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'configuration'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid local configuration: ${details}`);
  }

  const localDatabaseValues = [
    parsed.data.LOCAL_DB_HOST,
    parsed.data.LOCAL_DB_NAME,
    parsed.data.LOCAL_DB_USER,
    parsed.data.LOCAL_DB_PASS,
  ];
  const hasAnyLocalDatabaseConfig = localDatabaseValues.some((value) => value !== undefined);
  const hasCompleteLocalDatabaseConfig = localDatabaseValues.every((value) => value !== undefined);
  if (hasAnyLocalDatabaseConfig && !hasCompleteLocalDatabaseConfig) {
    throw new Error('LOCAL_DB_HOST, LOCAL_DB_NAME, LOCAL_DB_USER, and LOCAL_DB_PASS must be provided together');
  }

  const hasDatabaseConfig = parsed.data.DB_HOST !== undefined
    && parsed.data.DB_NAME !== undefined
    && parsed.data.DB_USER !== undefined
    && parsed.data.DB_PASS !== undefined;
  // DATABASE_URL is the active rewrite runtime selector. Legacy DB_* values
  // may remain in shared environment files for the PHP coexistence runtime,
  // but must not shadow the PostgreSQL URL used by this application.
  const databaseConfig: DatabaseConfig | undefined = parsed.data.DATABASE_URL
    ? parseDatabaseUrl(parsed.data.DATABASE_URL)
    : hasCompleteLocalDatabaseConfig
    ? {
        dialect: parsed.data.DB_DIALECT,
        host: parsed.data.LOCAL_DB_HOST!,
        port: parsed.data.LOCAL_DB_PORT,
        database: parsed.data.LOCAL_DB_NAME!,
        user: parsed.data.LOCAL_DB_USER!,
        password: parsed.data.LOCAL_DB_PASS!,
      }
    : hasDatabaseConfig
    ? {
        dialect: parsed.data.DB_DIALECT,
        host: parsed.data.DB_HOST!,
        port: parsed.data.DB_PORT,
        database: parsed.data.DB_NAME!,
        user: parsed.data.DB_USER!,
        password: parsed.data.DB_PASS!,
      }
    : parsed.data.REWRITE_DATABASE_URL ? parseDatabaseUrl(parsed.data.REWRITE_DATABASE_URL) : undefined;
  const databasePool = {
    connectionLimit: parsed.data.DB_POOL_SIZE,
    queueLimit: parsed.data.DB_POOL_QUEUE_LIMIT,
    connectTimeoutMs: parsed.data.DB_CONNECT_TIMEOUT_MS,
    idleTimeoutMs: parsed.data.DB_IDLE_TIMEOUT_MS,
    workerCount: parsed.data.DB_WORKER_COUNT,
    connectionBudget: parsed.data.DB_CONNECTION_BUDGET,
  };
  if (databasePool.connectionBudget !== undefined
    && databasePool.connectionLimit * databasePool.workerCount > databasePool.connectionBudget) {
    throw new Error('DB_POOL_SIZE multiplied by DB_WORKER_COUNT exceeds DB_CONNECTION_BUDGET');
  }

  const normalizeOptional = (value: string | undefined) => {
    const normalized = value?.trim();
    return !normalized || /^<[^>]+>$/.test(normalized) ? undefined : normalized;
  };
  const smtpHost = normalizeOptional(parsed.data.SMTP_HOST);
  const smtpUser = normalizeOptional(parsed.data.SMTP_USER);
  const smtpPass = normalizeOptional(parsed.data.SMTP_PASS);
  const smtpFrom = normalizeOptional(parsed.data.SMTP_FROM);
  const smtpValues = [smtpHost, smtpUser, smtpPass, smtpFrom];
  const hasAnySmtpConfig = smtpValues.some((value) => value !== undefined);
  const hasAuthPair = smtpUser !== undefined || smtpPass !== undefined;
  const incompleteSmtpConfig = hasAnySmtpConfig
    && (!smtpHost || !smtpFrom || (hasAuthPair && (!smtpUser || !smtpPass)));
  if (incompleteSmtpConfig && parsed.data.NODE_ENV === 'production') {
    throw new Error('SMTP_HOST and SMTP_FROM are required; SMTP_USER and SMTP_PASS must be provided together');
  }
  const smtp = smtpHost && smtpFrom ? {
    host: smtpHost, port: parsed.data.SMTP_PORT, user: smtpUser,
    password: smtpPass, from: smtpFrom, secure: parsed.data.SMTP_SECURE === 'true',
  } : undefined;
  if (smtp && parsed.data.NODE_ENV === 'production' && !smtp.secure) {
    throw new Error('SMTP_SECURE must be true in production');
  }

  return {
    port: parsed.data.PORT,
    host: parsed.data.HOST,
    jsonBodyLimit: parsed.data.JSON_BODY_LIMIT,
    webDistDir: parsed.data.WEB_DIST_DIR,
    database: databaseConfig ? 'configured' : 'not_configured',
    databaseConfig,
    databasePool,
    sessionSecret: parsed.data.SESSION_SECRET,
    devAuthUserId: parsed.data.DEV_AUTH_USER_ID,
    cronSecret: parsed.data.CRON_SECRET,
    aiSettingsEncryptionKey: parsed.data.AI_SETTINGS_ENCRYPTION_KEY || parsed.data.PLATFORM_AI_SETTINGS_ENCRYPTION_KEY,
    production: parsed.data.NODE_ENV === 'production',
    corsAllowedOrigins: parsed.data.CORS_ALLOWED_ORIGINS
      ? parsed.data.CORS_ALLOWED_ORIGINS.split(',').map((origin) => origin.trim()).filter(Boolean)
      : undefined,
    oauthClientIds: Object.fromEntries([
      ['github', parsed.data.GITHUB_CLIENT_ID],
      ['google', parsed.data.GOOGLE_CLIENT_ID],
      ['microsoft', parsed.data.MICROSOFT_CLIENT_ID],
      ['facebook', parsed.data.FACEBOOK_CLIENT_ID],
      ['wordpress_com', parsed.data.WORDPRESS_COM_CLIENT_ID],
      ['blogger', parsed.data.BLOGGER_CLIENT_ID],
      ['linkedin', parsed.data.LINKEDIN_CLIENT_ID],
      ['instagram', parsed.data.INSTAGRAM_CLIENT_ID],
    ].filter((entry): entry is [string, string] => typeof entry[1] === 'string' && entry[1].length > 0)),
    oauthClientSecrets: Object.fromEntries([
      ['github', parsed.data.GITHUB_CLIENT_SECRET],
      ['google', parsed.data.GOOGLE_CLIENT_SECRET],
      ['microsoft', parsed.data.MICROSOFT_CLIENT_SECRET],
      ['facebook', parsed.data.FACEBOOK_CLIENT_SECRET],
      ['wordpress_com', parsed.data.WORDPRESS_COM_CLIENT_SECRET],
      ['blogger', parsed.data.BLOGGER_CLIENT_SECRET],
      ['linkedin', parsed.data.LINKEDIN_CLIENT_SECRET],
      ['instagram', parsed.data.INSTAGRAM_CLIENT_SECRET],
    ].filter((entry): entry is [string, string] => typeof entry[1] === 'string' && entry[1].length > 0)),
    adminEmails: parsed.data.ADMIN_EMAILS?.split(',').map((email) => email.trim().toLowerCase()).filter(Boolean),
    adminGithubUsernames: parsed.data.ADMIN_GITHUB_USERNAMES?.split(',').map((username) => username.trim().toLowerCase()).filter(Boolean),
    aiProvider: parsed.data.AI_PROVIDER_ENDPOINT && parsed.data.AI_PROVIDER_API_KEY
      ? { endpoint: parsed.data.AI_PROVIDER_ENDPOINT, apiKey: parsed.data.AI_PROVIDER_API_KEY, model: parsed.data.AI_PROVIDER_MODEL || 'gpt-4o-mini' }
      : undefined,
    smtp,
  };
}

export function startupSummary(config: AppConfig, host?: string): string {
  return JSON.stringify({
    host,
    port: config.port,
    webDistDir: config.webDistDir ? '<configured>' : undefined,
    jsonBodyLimit: config.jsonBodyLimit,
    database: config.database,
    databasePool: config.databasePool,
  });
}

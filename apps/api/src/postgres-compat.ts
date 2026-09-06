import pg from 'pg';

const { Pool } = pg;

export type CompatResult = {
  affectedRows?: number;
  insertId?: number;
  rowCount?: number | null;
};

export type CompatQuery = (sql: string, values?: any[]) => Promise<[any, any]>;

export type CompatConnection = {
  query: CompatQuery;
  beginTransaction: () => Promise<void>;
  commit: () => Promise<void>;
  rollback: () => Promise<void>;
  release: () => void;
};

export type CompatPool = {
  query: CompatQuery;
  getConnection: () => Promise<CompatConnection>;
  end: () => Promise<void>;
};

function replaceQuestionMarks(sql: string): string {
  let parameter = 0;
  let quote: string | null = null;
  let result = '';
  for (let index = 0; index < sql.length; index += 1) {
    const character = sql[index];
    if (quote) {
      result += character;
      if (character === quote && sql[index - 1] !== '\\') quote = null;
      continue;
    }
    if (character === "'" || character === '"') {
      quote = character;
      result += character;
      continue;
    }
    if (character === '?') {
      parameter += 1;
      result += `$${parameter}`;
    } else {
      result += character;
    }
  }
  return result;
}

function mapPostgresError(error: unknown): unknown {
  if (!error || typeof error !== 'object' || !('code' in error)) return error;
  const mappedCodes: Record<string, string> = {
    '23505': 'ER_DUP_ENTRY',
    '23503': 'ER_NO_REFERENCED_ROW_2',
    '23514': 'ER_CHECK_CONSTRAINT_VIOLATED',
    '22P02': 'ER_TRUNCATED_WRONG_VALUE',
    '40001': 'ER_LOCK_DEADLOCK',
    '40P01': 'ER_LOCK_DEADLOCK',
    '55P03': 'ER_LOCK_WAIT_TIMEOUT',
  };
  const code = mappedCodes[String((error as { code?: unknown }).code)];
  if (code) (error as { code: string }).code = code;
  return error;
}

export function translateMySqlQuery(sql: string): string {
  let translated = sql
    .replaceAll('`', '"')
    .replace(/\bINSERT\s+IGNORE\s+INTO\b/giu, 'INSERT INTO')
    .replace(/\bON\s+DUPLICATE\s+KEY\s+UPDATE\b/giu, 'ON CONFLICT DO UPDATE SET')
    .replace(/\bVALUES\s*\(\s*([A-Za-z_][A-Za-z0-9_]*)\s*\)/giu, 'EXCLUDED.$1')
    .replace(/\bCURRENT_TIMESTAMP\(3\)/giu, 'CURRENT_TIMESTAMP(3)')
    .replace(/\bNOW\(\)/giu, 'CURRENT_TIMESTAMP')
    .replace(/DATE_ADD\(CURRENT_TIMESTAMP\(3\),\s*INTERVAL\s+(\d+)\s+(HOUR|DAY|WEEK|MONTH)\)/giu, "CURRENT_TIMESTAMP(3) + INTERVAL '$1 $2'")
    .replace(/\bTINYINT\(1\)/giu, 'INTEGER')
    .replace(/\bUNSIGNED\b/giu, '')
    .replace(/\s+COLLATE\s+[A-Za-z0-9_]+/giu, '')
    .replace(/\s+ENGINE\s*=\s*\w+/giu, '')
    .replace(/\s+DEFAULT\s+CHARSET\s*=\s*\w+/giu, '')
    .replace(/\s+CHARACTER\s+SET\s+\w+/giu, '');
  const upsertTable = translated.match(/INSERT\s+INTO\s+["']?([A-Za-z0-9_]+)["']?/iu)?.[1]?.toLowerCase();
  const conflictColumns: Record<string, string> = {
    accounts: 'provider, provider_account_id',
    navigation_items: 'page_id',
    page_slug_redirects: 'old_slug',
    platform_connections: 'user_id, platform',
    platform_oauth_apps: 'platform',
    rewrite_rate_limits: 'scope, subject',
    sessions: 'session_token',
    site_theme_code: 'theme_name',
  };
  if (upsertTable && translated.includes('ON CONFLICT DO UPDATE SET')) {
    const columns = conflictColumns[upsertTable];
    if (!columns) throw new Error(`PostgreSQL conflict key is not mapped for table: ${upsertTable}`);
    translated = translated.replace('ON CONFLICT DO UPDATE SET', `ON CONFLICT (${columns}) DO UPDATE SET`);
  }
  translated = replaceQuestionMarks(translated);
  return translated;
}

export function metadataQuery(sql: string): string | null {
  const showColumns = sql.match(/^\s*SHOW\s+COLUMNS\s+FROM\s+["`]?([A-Za-z0-9_]+)["`]?\s*$/iu);
  if (showColumns) {
    return `SELECT column_name AS "Field", data_type AS "Type", is_nullable AS "Null", '' AS "Key", column_default AS "Default", '' AS "Extra" FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = '${showColumns[1]}' ORDER BY ordinal_position`;
  }
  const showTables = sql.match(/^\s*SHOW\s+TABLES\s+LIKE\s+'([^']+)'\s*$/iu);
  if (showTables) {
    return `SELECT table_name AS "Tables_in_database" FROM information_schema.tables WHERE table_schema = current_schema() AND table_name = '${showTables[1]}'`;
  }
  return null;
}

export const tablesWithoutNumericId = new Set([
  'art_piece_categories',
  'collection_exhibits',
  'exhibit_categories',
  'platform_collection_items',
  'post_categories',
  'rewrite_rate_limits',
  'rewrite_schema_migrations',
  'sessions',
  'site_theme_code',
  'verification_tokens',
]);

export function withReturning(sql: string): string {
  if (!/^\s*INSERT\s+INTO\b/iu.test(sql) || /\bRETURNING\b/iu.test(sql)) return sql;
  const table = sql.match(/^\s*INSERT\s+INTO\s+["']?([A-Za-z0-9_]+)["']?/iu)?.[1];
  if (table && tablesWithoutNumericId.has(table.toLowerCase())) return sql;
  return `${sql.trimEnd()} RETURNING id`;
}

function resultFrom(queryResult: pg.QueryResult<any>, isInsert: boolean): [any[], CompatResult] {
  const rows = queryResult.rows || [];
  const result: CompatResult = { affectedRows: queryResult.rowCount ?? 0, rowCount: queryResult.rowCount };
  const inserted = rows[0]?.id;
  if (isInsert && inserted !== undefined && inserted !== null) result.insertId = Number(inserted) || undefined;
  Object.assign(rows, result);
  return [rows, result];
}

export function postgresPoolOptions(
  config: { host: string; port: number; database: string; user: string; password: string; ssl?: boolean },
  settings: { connectionLimit: number; connectTimeoutMs: number },
) {
  return {
    host: config.host,
    port: config.port,
    database: config.database,
    user: config.user,
    password: config.password,
    max: settings.connectionLimit,
    connectionTimeoutMillis: settings.connectTimeoutMs,
    idleTimeoutMillis: 60_000,
    ...(config.ssl ? { ssl: { rejectUnauthorized: false } } : {}),
  };
}

export function createPostgresPool(config: { host: string; port: number; database: string; user: string; password: string; ssl?: boolean }, settings: { connectionLimit: number; connectTimeoutMs: number }): CompatPool {
  const pool = new Pool(postgresPoolOptions(config, settings));
  const queryOn = async (client: Pick<pg.PoolClient, 'query'>, sourceSql: string, values: unknown[] = []): Promise<[any[], CompatResult]> => {
    const sql = metadataQuery(sourceSql) || withReturning(translateMySqlQuery(sourceSql));
    try {
      return resultFrom(await client.query(sql, values), /^\s*INSERT\s+INTO\b/iu.test(sql));
    } catch (error) {
      throw mapPostgresError(error);
    }
  };
  return {
    query: (sql, values) => queryOn(pool, sql, values),
    getConnection: async () => {
      const client = await pool.connect();
      return {
        query: (sql, values) => queryOn(client, sql, values),
        beginTransaction: async () => { await client.query('BEGIN'); },
        commit: async () => { await client.query('COMMIT'); },
        rollback: async () => { await client.query('ROLLBACK'); },
        release: () => client.release(),
      };
    },
    end: () => pool.end(),
  };
}
